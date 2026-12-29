"""Native config/option forms create modes without requiring YAML."""

from unittest.mock import patch

from homeassistant import config_entries
from homeassistant.data_entry_flow import FlowResultType
from pytest_homeassistant_custom_component.common import MockConfigEntry


async def test_create_mode_with_native_device_picker(hass):
    with patch("custom_components.modes_plus.async_setup_entry", return_value=True):
        result = await hass.config_entries.flow.async_init(
            "modes_plus", context={"source": config_entries.SOURCE_USER}
        )
        await hass.config_entries.flow.async_configure(
            result["flow_id"], {"next_step_id": "single"}
        )
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"], {"template": "custom"}
        )
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"], {"name": "Night", "priority": 10}
        )
        assert result["type"] is FlowResultType.MENU
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"], {"next_step_id": "device"}
        )
        assert result["step_id"] == "device"
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"],
            {"entity_id": "light.hall", "state": "on", "brightness": 15},
        )
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"], {"next_step_id": "finish"}
        )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"]["effects"]["light.hall"] == {"state": "on", "brightness": 38}


async def test_invalid_switch_brightness_and_options_cancel_do_not_mutate(hass):
    entry = MockConfigEntry(
        domain="modes_plus",
        title="Night",
        data={
            "name": "Night",
            "priority": 10,
            "effects": {"light.hall": {"state": "on"}},
            "values": {},
        },
    )
    entry.add_to_hass(hass)
    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"name": "Night", "priority": 10}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "device"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"entity_id": "switch.fan", "state": "on", "brightness": 15}
    )
    assert result["errors"]["base"] == "invalid_effect"
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {"entity_id": "light.bedroom", "state": "off", "brightness": 0},
    )
    assert "light.bedroom" not in entry.data["effects"]


async def test_behavior_and_remove_are_saved_through_options(hass):
    entry = MockConfigEntry(
        domain="modes_plus",
        title="Night",
        data={
            "name": "Night",
            "priority": 10,
            "effects": {"light.hall": {"state": "on"}},
            "values": {},
        },
    )
    entry.add_to_hass(hass)
    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"name": "Night", "priority": 20}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "behavior"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"key": "bedroom_brightness", "value": 15}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "remove"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"setting": "device:light.hall"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "finish"}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"]["values"] == {"bedroom_brightness": 15}
    assert not result["data"]["effects"]
    assert result["data"]["priority"] == 20


async def test_grouped_creation(hass):
    with patch("custom_components.modes_plus.async_setup_entry", return_value=True):
        flow = await hass.config_entries.flow.async_init(
            "modes_plus", context={"source": "user"}
        )
        assert flow["menu_options"] == ["single", "grouped"]
        fid = flow["flow_id"]
        await hass.config_entries.flow.async_configure(fid, {"next_step_id": "grouped"})
        for bad in ("Away", "Away,away", "Off,Home", "Home,"):
            result = await hass.config_entries.flow.async_configure(
                fid, {"name": "Presence", "states": bad}
            )
            assert result["errors"]["base"] == "invalid_states"
        result = await hass.config_entries.flow.async_configure(
            fid, {"name": "Presence", "states": "Home, Away"}
        )
        assert result["type"] is FlowResultType.CREATE_ENTRY
        states = result["data"]["states"]
        assert [s["name"] for s in states.values()] == ["Home", "Away"]
        flow = await hass.config_entries.options.async_init(result["result"].entry_id)
        fid = flow["flow_id"]
        key = next(iter(states))
        await hass.config_entries.options.async_configure(fid, {"state": key})
        await hass.config_entries.options.async_configure(
            fid, {"name": "Here", "priority": 15}
        )
        result = await hass.config_entries.options.async_configure(
            fid, {"next_step_id": "finish"}
        )
        assert result["data"]["states"][key]["name"] == "Here"


async def test_template_presets_and_calendar_dependency(hass):
    from custom_components.modes_plus.calendar_window import CALENDAR
    from custom_components.modes_plus.config_flow import TEMPLATES

    for template in [*TEMPLATES, "shabbat"]:
        flow = await hass.config_entries.flow.async_init(
            "modes_plus", context={"source": "user"}
        )
        await hass.config_entries.flow.async_configure(
            flow["flow_id"], {"next_step_id": "single"}
        )
        result = await hass.config_entries.flow.async_configure(
            flow["flow_id"], {"template": template}
        )
        defaults = {key.schema: key.default() for key in result["data_schema"].schema}
        assert defaults["name"] == TEMPLATES[template][0]
        assert defaults["shabbat_schedule"] == bool(
            template == "shabbat" and hass.states.get(CALENDAR[0])
        )
        if template == "shabbat":
            for key in CALENDAR:
                hass.states.async_set(key, "2027-01-01T16:00:00+00:00")
        hass.config_entries.flow.async_abort(flow["flow_id"])
