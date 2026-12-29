"""Register app-owned frontend assets through the shared HA+ lifecycle."""

from pathlib import Path

import voluptuous as vol
from homeassistant.components import websocket_api

from .const import DOMAIN
from .ha_plus_frontend import (
    async_register_frontend as register_frontend,
)
from .ha_plus_frontend import (
    async_unregister_frontend as unregister_frontend,
)


@websocket_api.websocket_command({vol.Required("type"): "modes_plus/snapshot"})
@websocket_api.async_response
async def snapshot(hass, connection, msg):
    manager = hass.data.get(DOMAIN)
    if manager is None:
        connection.send_error(msg["id"], "not_loaded", "HA+ Modes is not loaded")
        return
    # Check entity read access before exposing device settings to restricted users.
    from homeassistant.auth.permissions.const import POLICY_READ

    data = manager.snapshot()
    permitted = connection.user.permissions.check_entity
    data["effects"] = {
        key: value
        for key, value in data["effects"].items()
        if permitted(key, POLICY_READ)
    }
    data["errors"] = {
        key: value
        for key, value in data["errors"].items()
        if permitted(key, POLICY_READ)
    }
    for mode in data["modes"]:
        mode["effects"] = {
            key: value
            for key, value in mode["effects"].items()
            if permitted(key, POLICY_READ)
        }
    connection.send_result(msg["id"], data)


async def async_register_frontend(hass, manager):
    root = Path(__file__).parent
    await register_frontend(
        hass,
        domain=DOMAIN,
        module_url="/modes_plus/modes-plus.js",
        static_paths={
            "/modes_plus/modes-plus.js": root / "frontend/modes-plus.js",
            "/modes_plus/icon.png": root / "brand/icon.png",
        },
        webcomponent_name="modes-plus-panel",
        frontend_url_path="ha-plus-modes",
        sidebar_title="HA+ Modes",
        sidebar_icon="modes-plus:logo",
        require_admin=False,
        commands=(snapshot,),
    )


def async_unregister_frontend(hass):
    unregister_frontend(hass, "ha-plus-modes")
