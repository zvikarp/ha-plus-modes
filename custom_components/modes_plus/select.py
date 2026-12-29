"""A single native, recorded state for a grouped mode."""

from homeassistant.components.select import SelectEntity

from .const import DOMAIN
from .entity import ModeEntity


async def async_setup_entry(hass, entry, async_add_entities):
    manager = hass.data[DOMAIN]
    if manager.grouped(entry.entry_id):
        async_add_entities([ModeSelect(manager, entry, "state")])


class ModeSelect(ModeEntity, SelectEntity):
    _attr_name = None
    _attr_icon = "mdi:layers-outline"

    @property
    def choices(self):
        return {
            self.manager.modes[key]["name"]: key
            for key in self.manager.members(self.mode_id)
        }

    @property
    def options(self):
        return ["Off", *self.choices]

    @property
    def current_option(self):
        return next(
            (
                name
                for name, key in self.choices.items()
                if key in self.manager.state["active"]
            ),
            "Off",
        )

    @property
    def extra_state_attributes(self):
        return {"mode_id": self.mode_id, "states": self.choices}

    async def async_select_option(self, option):
        choices = self.choices
        group = self.manager.modes[next(iter(choices.values()))]["group"]
        await self.manager.select(
            group, "" if option == "Off" else choices[option], context=self._context
        )
