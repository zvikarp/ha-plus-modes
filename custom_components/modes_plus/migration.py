"""Explicit admin migration for pre-0.5 exclusive groups."""

from homeassistant.config_entries import ConfigEntryState
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er

from .const import DOMAIN
from .model import valid_names


async def combine(hass, owner_id, name):
    """Reattach existing entity unique IDs before removing obsolete entries."""
    manager = hass.data[DOMAIN]
    entries = hass.config_entries
    registry = er.async_get(hass)
    name = name.strip()
    async with manager.lock:
        group = manager.modes.get(owner_id, {}).get("group")
        keys = [owner_id] + [
            key
            for key, mode in manager.modes.items()
            if mode["group"] == group and key != owner_id
        ]
        if (
            manager.migrating
            or not name
            or not group
            or len(keys) < 2
            or any(manager.grouped(manager.owners[k]) for k in keys)
        ):
            raise HomeAssistantError("Select a member of an existing legacy group")
        if any(
            key in manager.state["active"] or key in manager.state["overrides"]
            for key in keys
        ):
            raise HomeAssistantError(
                "Clear active states and resume schedules before combining"
            )
        if any(
            e.entry_id not in keys
            and (
                name.casefold()
                in (
                    e.title.casefold(),
                    e.options.get("group", e.data.get("group", "")).casefold(),
                )
                or e.options.get("group", e.data.get("group", "")) == group
            )
            for e in entries.async_entries(DOMAIN)
        ):
            raise HomeAssistantError(
                "Name already in use or group contains unloaded entries"
            )
        states = {
            k: {
                **manager.modes[k],
                "name": manager.modes[k]["name"].removesuffix(" Mode").strip(),
                "group": name,
            }
            for k in keys
        }
        if not valid_names([state["name"] for state in states.values()]):
            raise HomeAssistantError(
                "State names must be distinct and cannot be Off, unknown or unavailable"
            )
        owner = entries.async_get_entry(owner_id)
        original = (owner.title, owner.data, owner.options)
        old = {
            item.entity_id: item
            for key in keys
            for item in er.async_entries_for_config_entry(registry, key)
        }
        if any(item.platform != DOMAIN for item in old.values()):
            raise HomeAssistantError("Group contains unrelated entities")
        manager.migrating.update(keys)
    try:
        for key in reversed(keys):
            if not await entries.async_unload(key):
                raise HomeAssistantError("Could not unload mode")
        entries.async_update_entry(
            owner, title=name, data={"name": name, "states": states}, options={}
        )
        for entity_id, item in old.items():
            if item.config_entry_id != owner_id:
                registry.async_update_entity(
                    entity_id, config_entry_id=owner_id, device_id=None
                )
        if not await entries.async_setup(owner_id):
            raise HomeAssistantError("Grouped device setup failed")
        select_id = registry.async_get_entity_id("select", DOMAIN, owner_id + "_state")
        device = registry.async_get(select_id).device_id if select_id else None
        if (
            not device
            or not hass.states.get(select_id)
            or any(
                (current := registry.async_get(entity_id)) is None
                or current.config_entry_id != owner_id
                or current.unique_id != item.unique_id
                or (not current.disabled and current.device_id != device)
                for entity_id, item in old.items()
            )
        ):
            raise HomeAssistantError("State migration did not preserve all entities")
    except Exception:
        if owner.data.get("states"):
            if owner.state == ConfigEntryState.LOADED:
                await entries.async_unload(owner_id)
            entries.async_update_entry(
                owner, title=original[0], data=original[1], options=original[2]
            )
            for entity_id, item in old.items():
                registry.async_update_entity(
                    entity_id,
                    config_entry_id=item.config_entry_id,
                    device_id=item.device_id,
                )
        for key in keys:
            if entries.async_get_entry(key).state != ConfigEntryState.LOADED:
                await entries.async_setup(key)
        raise
    finally:
        manager.migrating.difference_update(keys)
    for key in keys[1:]:
        if er.async_entries_for_config_entry(registry, key):
            raise HomeAssistantError("Old entry still owns entities")
        await entries.async_remove(key)
