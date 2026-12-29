"""Integration lifecycle and HA's real entity/service registration."""

from unittest.mock import AsyncMock, patch

import pytest
from homeassistant.exceptions import HomeAssistantError
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry


def entry(name="Shabbat", priority=50):
    return MockConfigEntry(
        domain="modes_plus",
        title=name,
        data={
            "name": name,
            "priority": priority,
            "effects": {},
            "values": {"bedroom_brightness": 15},
        },
    )


async def test_setup_entities_actions_options_and_unload(hass):
    mode = entry()
    mode.add_to_hass(hass)
    with (
        patch("custom_components.modes_plus.async_register_frontend", new=AsyncMock()),
        patch("custom_components.modes_plus.async_unregister_frontend"),
    ):
        # Skip frontend dependencies, but run the custom integration and platforms.
        with patch("homeassistant.setup.async_process_deps_reqs", return_value=True):
            assert await hass.config_entries.async_setup(mode.entry_id)
        await hass.async_start()
        await hass.async_block_till_done()
        manager = hass.data["modes_plus"]
        assert manager.ready
        switch = next(
            state
            for state in hass.states.async_all("switch")
            if state.attributes.get("mode_id") == mode.entry_id
        )
        metrics = {
            state.attributes["mode_metric"]: state.entity_id
            for state in hass.states.async_all("sensor")
            if state.attributes.get("mode_id") == mode.entry_id
        }
        assert set(metrics) == {
            "status",
            "control_source",
            "next_activation",
            "next_deactivation",
            "remaining_time",
        }
        assert hass.states.get(metrics["remaining_time"]).state == "unknown"
        await hass.services.async_call(
            "modes_plus",
            "activate",
            {"mode_id": mode.entry_id, "duration": 60},
            blocking=True,
        )
        await hass.async_block_till_done()
        assert hass.states.get(metrics["remaining_time"]).state == "60"
        assert hass.states.get(metrics["control_source"]).state == "automation"
        assert hass.states.get(metrics["next_deactivation"]).state != "unknown"
        sensor = next(
            state
            for state in hass.states.async_all("sensor")
            if state.entity_id == metrics["status"]
        )
        await hass.services.async_call(
            "switch", "turn_on", {"entity_id": switch.entity_id}, blocking=True
        )
        await hass.async_block_till_done()
        assert hass.states.get(switch.entity_id).state == "on"
        assert hass.states.get(sensor.entity_id).attributes["effective_values"] == {
            "bedroom_brightness": 15
        }
        await hass.services.async_call(
            "modes_plus", "deactivate", {"mode_id": mode.entry_id}, blocking=True
        )
        await hass.async_block_till_done()
        assert hass.states.get(switch.entity_id).state == "off"
        hass.config_entries.async_update_entry(
            mode, options={**mode.data, "priority": 100}
        )
        await hass.async_block_till_done()
        assert manager.modes[mode.entry_id]["priority"] == 100
        assert await hass.config_entries.async_unload(mode.entry_id)
        assert "modes_plus" not in hass.data
        assert not hass.services.has_service("modes_plus", "activate")


@patch("homeassistant.components.http.HomeAssistantHTTP.start", new=AsyncMock())
async def test_real_frontend_registration(
    hass, hass_client, hass_ws_client, hass_read_only_access_token
):
    assert await async_setup_component(hass, "http", {})
    assert await async_setup_component(hass, "frontend", {})
    from custom_components.modes_plus.frontend import (
        async_register_frontend,
        async_unregister_frontend,
    )
    from custom_components.modes_plus.manager import ModeManager

    manager = ModeManager(hass)
    hass.data["modes_plus"] = manager
    await async_register_frontend(hass, manager)
    assert "ha-plus-modes" in hass.data["frontend_panels"]
    client = await hass_client()
    response = await client.get("/modes_plus/modes-plus.js")
    assert response.status == 200
    assert "modes-plus-card" in await response.text()
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": "modes_plus/snapshot"})
    result = await ws.receive_json()
    assert result["success"]
    assert result["result"]["modes"] == []
    assert (
        hass.data["frontend_panels"]["ha-plus-modes"].sidebar_icon == "modes-plus:logo"
    )
    assert "history" not in result["result"]
    await hass.async_block_till_done()
    async_unregister_frontend(hass)
    assert "ha-plus-modes" not in hass.data["frontend_panels"]
    await async_register_frontend(hass, manager)
    assert "ha-plus-modes" in hass.data["frontend_panels"]
    async_unregister_frontend(hass)


async def test_recursive_mode_target_is_rejected_without_deadlock(hass):
    from homeassistant.helpers import entity_registry as er

    from custom_components.modes_plus.manager import ModeManager

    registry = er.async_get(hass)
    target = registry.async_get_or_create("switch", "modes_plus", "test_active")
    manager = ModeManager(hass)
    with pytest.raises(HomeAssistantError, match="another mode"):
        await manager._send(target.entity_id, {"state": "on"}, None)


async def test_concurrent_entry_startup_uses_one_shared_manager(hass):
    import asyncio

    entries = [entry("Night", 10), entry("Shabbat", 50), entry("Missile Alert", 100)]
    for mode in entries:
        mode.add_to_hass(hass)
    with (
        patch(
            "custom_components.modes_plus.async_register_frontend", new=AsyncMock()
        ) as register,
        patch("homeassistant.setup.async_process_deps_reqs", return_value=True),
    ):
        assert all(
            await asyncio.gather(
                *(hass.config_entries.async_setup(mode.entry_id) for mode in entries)
            )
        )
        await hass.async_block_till_done()
    manager = hass.data["modes_plus"]
    assert set(manager.modes) == {mode.entry_id for mode in entries}
    register.assert_awaited_once()
    states = [
        state
        for state in hass.states.async_all("switch")
        if state.attributes.get("mode_id") in manager.modes
    ]
    assert len(states) == 3


async def test_migration_and_select(hass):
    from homeassistant.helpers import device_registry as dr
    from homeassistant.helpers import entity_registry as er

    from custom_components.modes_plus.migration import combine

    modes = [
        MockConfigEntry(
            domain="modes_plus",
            title=name,
            data={"name": name, "group": "Old", "values": {"volume": i}},
        )
        for i, name in enumerate(("Shabbat Mode", "Chag Mode"))
    ]
    for mode in modes:
        mode.add_to_hass(hass)
    with (
        patch("custom_components.modes_plus.async_register_frontend", new=AsyncMock()),
        patch("custom_components.modes_plus.async_unregister_frontend"),
        patch("homeassistant.setup.async_process_deps_reqs", return_value=True),
    ):
        assert await hass.config_entries.async_setup(modes[0].entry_id)
        await hass.async_start()
        await hass.async_block_till_done()
        registry = er.async_get(hass)
        ids = {
            item.entity_id
            for mode in modes
            for item in er.async_entries_for_config_entry(registry, mode.entry_id)
        }
        assert len(ids) == 12
        owner = modes[0].entry_id
        await hass.data["modes_plus"].change(owner, True)
        with pytest.raises(HomeAssistantError):
            await combine(hass, owner, "Observant")
        await hass.data["modes_plus"].change(owner, False)
        await hass.services.async_call(
            "modes_plus",
            "combine_group",
            {"mode_id": owner, "name": "Observant"},
            blocking=True,
        )
        await hass.async_block_till_done()
        assert len(hass.config_entries.async_entries("modes_plus")) == 1
        devices = dr.async_get(hass)
        assert len(dr.async_entries_for_config_entry(devices, owner)) == 1
        assert len({registry.async_get(key).device_id for key in ids}) == 1
        select_id = registry.async_get_entity_id(
            "select", "modes_plus", owner + "_state"
        )
        assert hass.states.get(select_id).attributes["options"] == [
            "Off",
            "Shabbat",
            "Chag",
        ]
        for option in ("Shabbat", "Chag", "Off"):
            await hass.services.async_call(
                "select",
                "select_option",
                {"entity_id": select_id, "option": option},
                blocking=True,
            )
            await hass.async_block_till_done()
            assert hass.states.get(select_id).state == option
            for mode in modes:
                key = registry.async_get_entity_id(
                    "switch", "modes_plus", mode.entry_id + "_active"
                )
                assert hass.states.is_state(
                    key,
                    "on"
                    if mode.title.startswith(option)
                    or (mode.entry_id == owner and option == "Shabbat")
                    else "off",
                )
        assert await hass.config_entries.async_reload(owner)
        assert hass.states.get(select_id).state == "Off"
