"""Explain winning settings and expose effective behavior values."""

from datetime import timedelta
from math import ceil

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.const import UnitOfTime
from homeassistant.core import callback
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.util import dt as dt_util

from .const import DOMAIN
from .entity import ModeEntity
from .model import resolve


async def async_setup_entry(hass, entry, async_add_entities):
    manager = hass.data[DOMAIN]
    entities = []
    for key in manager.members(entry.entry_id):
        entities.append(ModeStatus(manager, entry, "status", key))
        entities.extend(
            ModeTiming(manager, entry, kind, key)
            for kind in (
                "control_source",
                "next_activation",
                "next_deactivation",
                "remaining_time",
            )
        )
    async_add_entities(entities)


class ModeTiming(ModeEntity, SensorEntity):
    """One fixed set of mode-level entities, independent of configured effects."""

    def __init__(self, manager, entry, kind, key):
        super().__init__(manager, entry, kind, key)
        self.kind = kind
        self._attr_name = kind.replace("_", " ").capitalize()
        if manager.grouped(entry.entry_id):
            self._attr_name = manager.modes[key]["name"] + " " + self._attr_name.lower()
        self._attr_extra_state_attributes = {
            "mode_id": self.mode_id,
            "mode_metric": kind,
        }
        if kind.startswith("next_"):
            self._attr_device_class = SensorDeviceClass.TIMESTAMP
        elif kind == "remaining_time":
            self._attr_device_class = SensorDeviceClass.DURATION
            self._attr_native_unit_of_measurement = UnitOfTime.MINUTES
        else:
            self._attr_icon = "mdi:source-branch"

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        if self.kind == "remaining_time":

            @callback
            def tick(_now):
                if self.native_value is not None:
                    self.async_write_ha_state()

            self.async_on_remove(
                async_track_time_interval(self.hass, tick, timedelta(minutes=1))
            )

    @property
    def native_value(self):
        timing = self.manager.timing(self.mode_id)
        if self.kind == "control_source":
            return timing[self.kind]
        if self.kind == "remaining_time":
            field = (
                "next_deactivation"
                if self.mode_id in self.manager.state["active"]
                else "next_activation"
            )
            if date := timing.get(field):
                return max(
                    0,
                    ceil(
                        (
                            dt_util.parse_datetime(date) - dt_util.utcnow()
                        ).total_seconds()
                        / 60
                    ),
                )
            return None
        return (
            dt_util.parse_datetime(timing[self.kind]) if timing.get(self.kind) else None
        )


class ModeStatus(ModeEntity, SensorEntity):
    @property
    def name(self):
        mode = self.manager.modes[self.mode_id]
        return mode["name"] + " status" if mode["group"] else "Status"

    _attr_icon = "mdi:home-switch"

    @property
    def native_value(self):
        if self.mode_id not in self.manager.state["active"]:
            return "inactive"
        effects, values = resolve(self.manager.modes, self.manager.state["active"])
        owned = sum(
            item["mode_id"] == self.mode_id
            for item in [*effects.values(), *values.values()]
        )
        total = len(self.manager.modes[self.mode_id]["effects"]) + len(
            self.manager.modes[self.mode_id]["values"]
        )
        return (
            "overridden"
            if total and not owned
            else "partially_overridden"
            if owned < total
            else "active"
        )

    @property
    def extra_state_attributes(self):
        snapshot = self.manager.snapshot()
        return {
            "mode_id": self.mode_id,
            "mode_metric": "status",
            **self.manager.timing(self.mode_id),
            "effective_values": {
                key: item["value"] for key, item in snapshot["values"].items()
            },
            "effective_effects": snapshot["effects"],
            "errors": snapshot["errors"],
            **self.manager.state["active"].get(self.mode_id, {}),
        }
