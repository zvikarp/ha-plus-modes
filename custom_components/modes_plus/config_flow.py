"""Native mode forms with entity pickers and reusable effect editing."""

from uuid import uuid4

import voluptuous as vol
from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers import selector

from .calendar_window import CALENDAR
from .const import DOMAIN
from .model import valid_names, validate


def basics(defaults):
    return vol.Schema(
        {
            vol.Required("name", default=defaults.get("name", "")): str,
            vol.Required(
                "priority", default=defaults.get("priority", 10)
            ): selector.NumberSelector(
                selector.NumberSelectorConfig(
                    min=0, max=1000, mode=selector.NumberSelectorMode.BOX
                )
            ),
            vol.Required(
                "shabbat_schedule", default=defaults.get("shabbat_schedule", False)
            ): selector.BooleanSelector(),
            vol.Optional(
                "icon", default=defaults.get("icon", "mdi:home-switch")
            ): selector.IconSelector(),
        }
    )


class ModeEditor:
    """Shared creation/options wizard, leaving storage to its owning flow."""

    _definition = None

    async def _basics(self, step_id, user_input, defaults):
        errors = {}
        if user_input is not None:
            try:
                self._definition = validate({**defaults, **user_input})
                self._definition["name"] = self._definition["name"].strip()
                if getattr(self, "_states", None) and not valid_names(
                    [
                        self._definition["name"] if key == self._key else item["name"]
                        for key, item in self._states.items()
                    ]
                ):
                    raise ValueError("Duplicate state")
            except ValueError:
                errors["base"] = "invalid_definition"
            else:
                return await self.async_step_settings()
        return self.async_show_form(
            step_id=step_id, data_schema=basics(user_input or defaults), errors=errors
        )

    async def async_step_settings(self, user_input=None):
        return self.async_show_menu(
            step_id="settings", menu_options=["device", "behavior", "remove", "finish"]
        )

    async def async_step_device(self, user_input=None):
        errors = {}
        if user_input is not None:
            effect = {"state": user_input["state"]}
            if user_input.get("brightness", 0):
                effect["brightness"] = round(user_input["brightness"] * 255 / 100)
            entity_id = user_input["entity_id"]
            try:
                from homeassistant.helpers import entity_registry as er

                registry_entry = er.async_get(self.hass).async_get(entity_id)
                if registry_entry and registry_entry.platform == DOMAIN:
                    raise ValueError("Cannot control mode switches")
                validate({**self._definition, "effects": {entity_id: effect}})
            except ValueError:
                errors["base"] = "invalid_effect"
            else:
                self._definition["effects"][entity_id] = effect
                return await self.async_step_settings()
        return self.async_show_form(
            step_id="device",
            data_schema=vol.Schema(
                {
                    vol.Required("entity_id"): selector.EntitySelector(
                        selector.EntitySelectorConfig(domain=["light", "switch"])
                    ),
                    vol.Required("state", default="on"): selector.SelectSelector(
                        selector.SelectSelectorConfig(options=["on", "off"])
                    ),
                    vol.Optional("brightness", default=0): selector.NumberSelector(
                        selector.NumberSelectorConfig(
                            min=0,
                            max=100,
                            step=1,
                            unit_of_measurement="%",
                            mode=selector.NumberSelectorMode.SLIDER,
                        )
                    ),
                }
            ),
            errors=errors,
        )

    async def async_step_behavior(self, user_input=None):
        errors = {}
        if user_input is not None:
            key = user_input["key"].strip()
            if not key:
                errors["base"] = "invalid_definition"
            else:
                self._definition["values"][key] = user_input["value"]
                return await self.async_step_settings()
        return self.async_show_form(
            step_id="behavior",
            data_schema=vol.Schema(
                {
                    vol.Required("key"): str,
                    vol.Required("value", default=15): selector.NumberSelector(
                        selector.NumberSelectorConfig(
                            min=0, max=100, mode=selector.NumberSelectorMode.BOX
                        )
                    ),
                }
            ),
            errors=errors,
        )

    async def async_step_remove(self, user_input=None):
        choices = [
            {"value": "device:" + key, "label": key}
            for key in self._definition["effects"]
        ] + [
            {"value": "value:" + key, "label": key}
            for key in self._definition["values"]
        ]
        if not choices:
            return await self.async_step_settings()
        if user_input is not None:
            kind, key = user_input["setting"].split(":", 1)
            self._definition["effects" if kind == "device" else "values"].pop(key, None)
            return await self.async_step_settings()
        return self.async_show_form(
            step_id="remove",
            data_schema=vol.Schema(
                {
                    vol.Required("setting"): selector.SelectSelector(
                        selector.SelectSelectorConfig(options=choices)
                    )
                }
            ),
        )


# Name, Material Design icon, priority, suggested exclusive group, setup hint.
TEMPLATES = {
    "custom": ("", "home-switch", 10, "", "Choose your own settings."),
    "home": (
        "Home",
        "home",
        10,
        "Presence",
        "Restore everyday lighting when someone arrives.",
    ),
    "away": (
        "Away",
        "home-export-outline",
        20,
        "Presence",
        "Link this switch to your last-person-leaves automation.",
    ),
    "vacation": (
        "Vacation",
        "airplane",
        30,
        "Presence",
        "Use for extended absences and occupancy simulation.",
    ),
    "sleep": (
        "Sleep",
        "weather-night",
        40,
        "",
        "Choose bedroom lights and a low brightness.",
    ),
    "guests": (
        "Guests",
        "account-group",
        30,
        "",
        "Keep guest areas lit and use the Active switch in privacy rules.",
    ),
    "movie": ("Movie", "movie-open", 35, "", "Dim the lights around the screen."),
    "cleaning": (
        "Cleaning",
        "broom",
        45,
        "",
        "Choose work lights and set full brightness.",
    ),
    "quiet": (
        "Quiet",
        "volume-off",
        50,
        "",
        "Use Active as a condition in announcement automations.",
    ),
    "baby": (
        "Baby sleeping",
        "baby-face-outline",
        60,
        "",
        "Choose nursery lights and suppress chimes in your automations.",
    ),
    "alert": (
        "Alert",
        "alert",
        100,
        "",
        "Choose emergency lighting. Keep this independent so other modes resume.",
    ),
    "shabbat": (
        "Shabbat",
        "candelabra",
        50,
        "",
        "Uses Jewish Calendar candle lighting and Havdalah with 30-minute buffers.",
    ),
    "chag": (
        "Chag",
        "calendar-star",
        50,
        "",
        "Manual holiday mode. Connect a holiday automation to Active for specific festivals.",
    ),
}


class ModesConfigFlow(ModeEditor, config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        return self.async_show_menu(step_id="user", menu_options=["single", "grouped"])

    async def async_step_grouped(self, user_input=None):
        errors = {}
        if user_input is not None:
            name = user_input["name"].strip()
            names = [s.strip() for s in user_input["states"].split(",")]
            taken = {
                item.entry_id
                for item in self.hass.config_entries.async_entries(DOMAIN)
                if name.casefold()
                in (
                    item.title.casefold(),
                    item.options.get("group", item.data.get("group", "")).casefold(),
                )
            }
            if name and not taken and valid_names(names):
                states = {
                    uuid4().hex: validate({"name": state, "priority": 10})
                    for state in names
                }
                return self.async_create_entry(
                    title=name, data={"name": name, "states": states}
                )
            errors["base"] = "invalid_states"
        return self.async_show_form(
            step_id="grouped",
            data_schema=vol.Schema(
                {vol.Required("name"): str, vol.Required("states"): str}
            ),
            errors=errors,
        )

    async def async_step_single(self, user_input=None):
        if user_input is None:
            return self.async_show_form(
                step_id="single",
                data_schema=vol.Schema(
                    {
                        vol.Required(
                            "template", default="custom"
                        ): selector.SelectSelector(
                            selector.SelectSelectorConfig(
                                options=[
                                    {"value": key, "label": item[0] or "Blank mode"}
                                    for key, item in TEMPLATES.items()
                                ],
                                mode=selector.SelectSelectorMode.DROPDOWN,
                            )
                        )
                    }
                ),
            )
        self._template = user_input["template"]
        return await self.async_step_details()

    async def async_step_details(self, user_input=None):
        name, icon, priority, _, hint = TEMPLATES[self._template]
        calendar = self._template == "shabbat"
        if calendar and not all(self.hass.states.get(key) for key in CALENDAR):
            hint += " Missing Jewish Calendar sensors. Set up Jewish Calendar first or leave the schedule off."
            calendar = False
        defaults = {
            "name": name,
            "icon": "mdi:" + icon,
            "priority": priority,
            "group": "",
            "shabbat_schedule": calendar,
        }
        result = await self._basics("details", user_input, defaults)
        if result.get("step_id") == "details":
            result["description_placeholders"] = {"hint": hint}
        return result

    async def async_step_finish(self, user_input=None):
        return self.async_create_entry(
            title=self._definition["name"], data=self._definition
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return ModesOptionsFlow(config_entry)


class ModesOptionsFlow(ModeEditor, config_entries.OptionsFlow):
    def __init__(self, entry):
        self._entry = entry

    async def async_step_init(self, user_input=None):
        from copy import deepcopy

        data = deepcopy({**self._entry.data, **self._entry.options})
        if "states" not in data:
            return await self._basics("init", user_input, data)
        self._states = data["states"]
        if user_input is not None:
            self._key = user_input["state"]
            return await self.async_step_state()
        choices = [
            {"value": key, "label": item["name"]} for key, item in self._states.items()
        ]
        return self.async_show_form(
            step_id="choose",
            data_schema=vol.Schema(
                {
                    vol.Required("state"): selector.SelectSelector(
                        selector.SelectSelectorConfig(options=choices)
                    )
                }
            ),
        )

    async def async_step_choose(self, user_input=None):
        return await self.async_step_init(user_input)

    async def async_step_state(self, user_input=None):
        return await self._basics("state", user_input, self._states[self._key])

    async def async_step_finish(self, user_input=None):
        if hasattr(self, "_states"):
            self._states[self._key] = self._definition
            return self.async_create_entry(
                title="",
                data={
                    "name": self._entry.options.get("name", self._entry.data["name"]),
                    "states": self._states,
                },
            )
        self.hass.config_entries.async_update_entry(
            self._entry, title=self._definition["name"]
        )
        return self.async_create_entry(title="", data=self._definition)
