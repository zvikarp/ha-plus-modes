"""Serialized durable mode transitions and guarded device restoration."""

import asyncio
from datetime import timedelta

from homeassistant.auth.permissions.const import POLICY_CONTROL
from homeassistant.core import Context, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import (
    async_track_point_in_utc_time,
    async_track_state_change_event,
)
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .calendar_window import CALENDAR, window
from .const import DOMAIN, SIGNAL
from .model import definitions, resolve


class ModeManager:
    def __init__(self, hass):
        self.hass = hass
        self.modes = {}
        self.state = {"active": {}, "baselines": {}, "applied": {}, "history": []}
        self.owners = {}
        self.migrating = set()
        self.grouped_entries = set()
        self.errors = {}
        self.lock = asyncio.Lock()
        self.store = Store(hass, 1, DOMAIN)
        self.cancel_timer = None
        self.ready = False
        self.listeners = []
        self.state["overrides"] = {}
        self.interval = None
        self.recorded = {}
        self.forecast = {}

    async def load(self):
        saved = await self.store.async_load()
        if saved:
            self.state.update(saved)
            self.recorded = saved.get("recorded", {})
            if saved.get("interval"):
                self.interval = tuple(
                    dt_util.parse_datetime(d) for d in saved["interval"]
                )

    def definition(self, entry):
        states = definitions(entry)
        self.modes.update(states)
        self.owners.update({key: entry.entry_id for key in states})
        if "states" in entry.options or "states" in entry.data:
            self.grouped_entries.add(entry.entry_id)

    def grouped(self, entry_id):
        return entry_id in self.grouped_entries

    def members(self, entry_id):
        return [key for key, owner in self.owners.items() if owner == entry_id]

    async def start(self):
        async with self.lock:
            first_start = not self.ready
            if first_start:
                self.listeners.append(
                    async_track_state_change_event(self.hass, CALENDAR, self._on_timer)
                )
            self.ready = True
            self.state["overrides"] = {
                k: v
                for k, v in self.state["overrides"].items()
                if self.modes.get(k, {}).get("shabbat_schedule")
            }
            self.state["active"] = {
                key: value
                for key, value in self.state["active"].items()
                if key in self.modes
            }
            self._expire()
            await self._reconcile(force=first_start)
            self._timer()

    async def _authorize(self, entity_ids, context):
        if not context or not context.user_id:
            return
        user = await self.hass.auth.async_get_user(context.user_id)
        if user is None or any(
            not user.permissions.check_entity(key, POLICY_CONTROL) for key in entity_ids
        ):
            raise HomeAssistantError(
                "You do not have permission to control these mode devices"
            )

    async def change(self, mode_id, active, duration=0, context=None):
        async with self.lock:
            await self._change_locked(mode_id, active, duration, context)

    async def select(
        self, group, mode_id, duration=0, context=None, standalone_mode_id=None
    ):
        """Validate membership and choose/clear a group under the transition lock."""
        async with self.lock:
            if group:
                known = {mode["group"] for mode in self.modes.values() if mode["group"]}
                if group not in known or standalone_mode_id is not None:
                    raise HomeAssistantError("Unknown group")
                members = {
                    key for key, mode in self.modes.items() if mode["group"] == group
                }
            else:
                if (
                    standalone_mode_id not in self.modes
                    or self.modes[standalone_mode_id]["group"]
                ):
                    raise HomeAssistantError("Choose an independent mode")
                members = {standalone_mode_id}
            if mode_id:
                if mode_id not in members:
                    raise HomeAssistantError(
                        "This mode does not belong to the selected group"
                    )
                await self._change_locked(mode_id, True, duration, context)
            else:
                for key in sorted(members & self.state["active"].keys()):
                    await self._change_locked(key, False, 0, context)

    async def _change_locked(self, mode_id, active, duration, context):
        if self.migrating:
            raise HomeAssistantError("Mode migration in progress")
        if mode_id not in self.modes:
            raise HomeAssistantError("Unknown mode")
        if not self.ready:
            raise HomeAssistantError(
                "Modes are waiting for Home Assistant to finish starting"
            )
        affected = set(self.modes[mode_id]["effects"])
        registry = er.async_get(self.hass)
        affected.update(
            item.entity_id
            for item in er.async_entries_for_config_entry(
                registry, self.owners[mode_id]
            )
            if item.domain in ("switch", "select")
        )
        group = self.modes[mode_id]["group"]
        if group:
            for key in self.state["active"]:
                if self.modes[key]["group"] == group:
                    affected.update(self.modes[key]["effects"])
                    affected.update(
                        item.entity_id
                        for item in er.async_entries_for_config_entry(
                            registry, self.owners[key]
                        )
                        if item.domain in ("switch", "select")
                    )
        await self._authorize(affected, context)
        scheduled = self.modes[mode_id].get("shabbat_schedule")
        if active is None and not scheduled:
            raise HomeAssistantError("This mode has no schedule")
        if scheduled:
            if active is None:
                self.state["overrides"].pop(mode_id, None)
            else:
                self.state["overrides"][mode_id] = {
                    "until": (
                        dt_util.utcnow() + timedelta(minutes=duration)
                    ).isoformat()
                    if duration
                    else None
                }
        if active:
            group = self.modes[mode_id]["group"]
            if group:
                for other in list(self.state["active"]):
                    if other != mode_id and self.modes[other]["group"] == group:
                        self.state["active"].pop(other)
                        self.state["overrides"].pop(other, None)
            now = dt_util.utcnow()
            self.state["active"][mode_id] = {
                "since": self.state["active"]
                .get(mode_id, {})
                .get("since", now.isoformat()),
                "until": (now + timedelta(minutes=duration)).isoformat()
                if duration
                else None,
                "source": "user" if context and context.user_id else "automation",
            }
        elif active is False:
            self.state["active"].pop(mode_id, None)
        self._expire()
        # Commit intent before device commands: restart recovery can finish a transition.
        await self.store.async_save(self.state)
        await self._reconcile(context)
        self._timer()

    def _expire(self):
        now = dt_util.utcnow()
        if any(m.get("shabbat_schedule") for m in self.modes.values()):
            self.interval = window(self.hass, self.interval, now)
            if self.interval:
                self.state["interval"] = [d.isoformat() for d in self.interval]
        else:
            self.interval = None
            self.state.pop("interval", None)
        self._advance(self.state["active"], self.state["overrides"], now)
        # Replay the same rules on copies. A return to auto need not toggle power.
        active = self.state["active"].copy()
        overrides = self.state["overrides"].copy()
        self.forecast = {key: {} for key in self.modes}
        for when in sorted(set(self._deadlines(now))):
            before = set(active)
            self._advance(active, overrides, when)
            for key in before ^ active.keys():
                field = "next_activation" if key in active else "next_deactivation"
                self.forecast[key].setdefault(field, when.isoformat())

    def _advance(self, active, overrides, now):
        """Apply elapsed deadlines and let explicit group choices outrank calendar."""
        for entries in (active, overrides):
            for key, item in list(entries.items()):
                if item["until"] and dt_util.parse_datetime(item["until"]) <= now:
                    entries.pop(key)
        if not self.interval:
            return
        start, end = self.interval
        occupied = {
            self.modes[key]["group"]
            for key, item in active.items()
            if item.get("source") != "calendar"
        }
        for key in sorted(
            self.modes, key=lambda k: (self.modes[k]["priority"], k), reverse=True
        ):
            mode = self.modes[key]
            if not mode.get("shabbat_schedule") or key in overrides:
                continue
            group = mode["group"]
            if not start <= now < end or (group and group in occupied):
                active.pop(key, None)
                continue
            occupied.add(group)
            active[key] = {
                "since": active.get(key, {}).get("since", now.isoformat()),
                "source": "calendar",
                "until": end.isoformat(),
            }

    def timing(self, key):
        running = self.state["active"].get(key)
        if key in self.state["overrides"]:
            control = "manual"
        elif self.modes[key].get("shabbat_schedule"):
            control = "calendar"
        else:
            control = running["source"] if running else "idle"
        return {"control_source": control, **self.forecast.get(key, {})}

    def schedule(self, key):
        if not self.modes[key].get("shabbat_schedule"):
            return {}
        override = self.state["overrides"].get(key)
        now = dt_util.utcnow()
        dates = [d.isoformat() for d in self.interval or () if d > now]
        return {
            "control": "manual" if override else "auto",
            "next_toggle": override["until"] if override else next(iter(dates), None),
            "next_on": dates[0] if len(dates) == 2 else None,
            "next_off": dates[-1] if dates else None,
        }

    def _deadlines(self, now):
        for entries in (self.state["active"], self.state["overrides"]):
            for item in entries.values():
                if item["until"]:
                    yield dt_util.parse_datetime(item["until"])
        yield from (d for d in self.interval or () if d > now)

    def _timer(self):
        if self.cancel_timer:
            self.cancel_timer()
            self.cancel_timer = None
        deadlines = list(self._deadlines(dt_util.utcnow()))
        if deadlines:
            self.cancel_timer = async_track_point_in_utc_time(
                self.hass, self._on_timer, min(deadlines)
            )

    async def _on_timer(self, _now):
        async with self.lock:
            self._expire()
            await self._reconcile()
            self._timer()

    def snapshot(self):
        effects, values = resolve(self.modes, self.state["active"])
        return {
            "groups": sorted(
                {mode["group"] for mode in self.modes.values() if mode["group"]},
                key=str.casefold,
            ),
            "modes": [
                {
                    "id": key,
                    "device_entry": self.owners[key],
                    **mode,
                    **self.schedule(key),
                    **self.timing(key),
                    "active": self.state["active"].get(key),
                }
                for key, mode in self.modes.items()
            ],
            "effects": effects,
            "values": values,
            "errors": self.errors,
        }

    def _read(self, entity_id):
        state = self.hass.states.get(entity_id)
        if not state or state.state not in ("on", "off"):
            return None
        result = {"state": state.state}
        if (
            entity_id.startswith("light.")
            and state.state == "on"
            and state.attributes.get("brightness") is not None
        ):
            result["brightness"] = state.attributes["brightness"]
        return result

    async def _send(self, entity_id, desired, context):
        registry_entry = er.async_get(self.hass).async_get(entity_id)
        if registry_entry and registry_entry.platform == DOMAIN:
            raise HomeAssistantError(
                "A mode cannot control another mode switch; use exclusive groups instead"
            )
        await self._authorize([entity_id], context)
        domain = entity_id.split(".")[0]
        data = {"entity_id": entity_id}
        if "brightness" in desired:
            data["brightness"] = desired["brightness"]
        await self.hass.services.async_call(
            domain, "turn_" + desired["state"], data, blocking=True, context=context
        )

    async def _reconcile(self, context=None, *, force=False):
        effects, values = resolve(self.modes, self.state["active"])
        current = {
            key: {
                "mode": self.modes[key]["name"],
                "source": self.state["active"][key].get("source"),
                "values": {
                    k: v["value"] for k, v in values.items() if v["mode_id"] == key
                },
            }
            for key in self.state["active"]
        }
        for key in sorted(current.keys() | self.recorded.keys()):
            if current.get(key) != self.recorded.get(key):
                item = current.get(key) or self.recorded[key]
                self.state["history"].insert(
                    0,
                    {
                        **item,
                        "mode_id": key,
                        "active": key in current,
                        "at": dt_util.utcnow().isoformat(),
                    },
                )
        del self.state["history"][100:]
        self.recorded = current
        self.state["recorded"] = current
        self.errors = {}
        for entity_id in set(effects) | set(self.state["baselines"]):
            current = self._read(entity_id)
            if entity_id in effects:
                desired = effects[entity_id]["desired"]
                if current is None:
                    self.errors[entity_id] = (
                        "Device unavailable; retry when it is available."
                    )
                    continue
                self.state["baselines"].setdefault(entity_id, current)
                if (
                    not force
                    and self.state["applied"].get(entity_id, {}).get("desired")
                    == desired
                ):
                    continue  # Preserve manual changes until the winning effect changes.
            else:
                applied = self.state["applied"].get(entity_id)
                if current is None:
                    self.errors[entity_id] = (
                        "Cannot restore an unavailable device; retry."
                    )
                    continue
                # Restore only if no later command has changed the device context.
                live = self.hass.states.get(entity_id)
                if not applied or live.context.id != applied["context_id"]:
                    self.state["baselines"].pop(entity_id, None)
                    self.state["applied"].pop(entity_id, None)
                    continue
                desired = self.state["baselines"][entity_id]
            command_context = Context(
                parent_id=context.id if context else None,
                user_id=context.user_id if context else None,
            )
            await self.store.async_save(self.state)
            try:
                async with asyncio.timeout(10):
                    await self._send(entity_id, desired, command_context)
            except TimeoutError:
                self.errors[entity_id] = (
                    "Device action timed out; check the device and retry."
                )
                continue
            except HomeAssistantError as err:
                self.errors[entity_id] = str(err)
                continue
            if entity_id in effects:
                self.state["applied"][entity_id] = {
                    "desired": desired,
                    "context_id": command_context.id,
                }
            else:
                self.state["baselines"].pop(entity_id, None)
                self.state["applied"].pop(entity_id, None)
        await self.store.async_save(self.state)
        async_dispatcher_send(self.hass, SIGNAL)

    async def retry(self, context=None):
        async with self.lock:
            await self._authorize(
                set(self.state["baselines"])
                | {
                    entity_id
                    for key in self.state["active"]
                    for entity_id in self.modes[key]["effects"]
                },
                context,
            )
            await self._reconcile(context)

    async def update(self, entry):
        async with self.lock:
            self.definition(entry)
            for key in self.members(entry.entry_id):
                if not self.modes[key].get("shabbat_schedule"):
                    self.state["overrides"].pop(key, None)
            if self.ready:
                self._expire()
                await self._reconcile()
                self._timer()

    async def remove(self, mode_id):
        async with self.lock:
            for key in self.members(mode_id):
                self.modes.pop(key)
                self.owners.pop(key)
                self.state["overrides"].pop(key, None)
                self.state["active"].pop(key, None)
            self.grouped_entries.discard(mode_id)
            if self.ready:
                self._expire()
                await self._reconcile()
                self._timer()

    @callback
    def close(self):
        if self.cancel_timer:
            self.cancel_timer()
        for unsubscribe in self.listeners:
            unsubscribe()
