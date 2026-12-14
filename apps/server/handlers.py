"""Action handlers for WebSocket events"""
import logging
from state import StateManager
from connection import ConnectionManager, Event
from sonos import play_favorite, discover
import sys
from sources import Sources

logger = logging.getLogger(__name__)

async def handle_active_device(manager: ConnectionManager, ws, state: StateManager, data: dict):
    """Handle active device selection"""
    device_name = data.get("device_name")
    previous_device = state.active_device
    matching_device = next(
        (d for d in state.devices if d.player_name == device_name), None
    )
    if matching_device:
        state.active_device = matching_device  # Auto-syncs to all clients

        # Update favorites for the new active device
        try:
            sources = Sources(state.active_device)
            state.favorites = sources.get_sources()
        except Exception as e:
            logger.error(f"Failed to get favorites for {device_name}: {e}")

        # Import here to avoid circular imports
        from main import _subscribe_to_device_events, _unsubscribe_from_device

        # Unsubscribe from previous device
        if previous_device and previous_device.player_name != matching_device.player_name:
            await _unsubscribe_from_device(previous_device.player_name, stop_listener=False)

        # Subscribe to new device
        await _subscribe_to_device_events(matching_device)
    else:
        await manager.send_event(
            Event(type="error", data={"message": "Device not found"}), ws
        )

async def handle_play(manager: ConnectionManager, ws, state: StateManager, data: dict):
    """Handle play favorite action"""
    favorite_id = data.get("favorite_id")
    queue_index = data.get("queue_index")

    if state.active_device and favorite_id:
        favorite = next(
            (fav for fav in state.favorites if fav["id"] == favorite_id), None
        )
        if not favorite:
            await manager.send_event(
                Event(type="error", data={"message": "Favorite not found"}), ws
            )
            return
        play_favorite(state.active_device, favorite)
    elif state.active_device and queue_index:
        state.active_device.play_from_queue(queue_index)
    else:
        await manager.send_event(
            Event(type="error", data={"message": "No active device or favorite ID"}), ws
        )

async def handle_volume(manager: ConnectionManager, ws, state: StateManager, data: dict):
    """Handle volume adjustment"""
    new_volume = data.get("volume")

    if isinstance(new_volume, int) and 0 <= new_volume <= 100:
        state.volume = new_volume  # Auto-syncs to all clients
    else:
        await manager.send_event(
            Event(type="error", data={"message": "Invalid volume"}), ws
        )

    if (state.active_device is None):
        return
    
    state.active_device.set_relative_volume(new_volume - state.active_device.volume)   

async def handle_brightness(manager: ConnectionManager, ws, state: StateManager, data: dict):
    """Handle screen brightness adjustment"""
    brightness = data.get("brightness")
    duration = data.get("duration", 0.4)

    if not isinstance(brightness, (int, float)) or not 0 <= brightness <= 100:
        await manager.send_event(
            Event(type="error", data={"message": "Invalid brightness"}), ws
        )
        return

    if not isinstance(duration, (int, float)) or duration < 0:
        await manager.send_event(
            Event(type="error", data={"message": "Invalid duration"}), ws
        )
        return

    state.brightness = brightness

    if state.backlight:
        state.backlight.fade_to(brightness, duration)

async def handle_playback_toggle(manager: ConnectionManager, ws, state: StateManager, data: dict):
    """Handle pause action"""
    if state.active_device:
        info = state.active_device.get_current_transport_info()
        if info["current_transport_state"] == "PLAYING":
            return  state.active_device.pause()
        else:
            state.active_device.play()

    else:
        await manager.send_event(
            Event(type="error", data={"message": "No active device"}), ws
        )

async def handle_kill(manager: ConnectionManager, ws, state: StateManager, data: dict):
    await manager.send_event(
        Event(type="info", data={"message": "Server is shutting down"}), ws
    )
    sys.exit(0)

async def handle_scan_devices(manager: ConnectionManager, ws, state: StateManager, data: dict):
    devices = list(discover() or [])
    state.devices = devices

async def handle_skip_forward(manager: ConnectionManager, ws, state: StateManager, data: dict):
    if state.active_device:
        state.active_device.next()
    else:
        await manager.send_event(
            Event(type="error", data={"message": "No active device"}), ws
        )

async def handle_skip_backward(manager: ConnectionManager, ws, state: StateManager, data: dict):
    if state.active_device:
        state.active_device.previous()
    else:
        await manager.send_event(
            Event(type="error", data={"message": "No active device"}), ws
        )

async def dispatch_action(
    action_type: str,
    manager: ConnectionManager,
    ws,
    state: StateManager,
    data: dict,
):
    """Dispatch action to appropriate handler using match-case"""
    match action_type:
        case "active-device":
            await handle_active_device(manager, ws, state, data)
        case "play":
            await handle_play(manager, ws, state, data)
        case "volume":
            await handle_volume(manager, ws, state, data)
        case "brightness":
            await handle_brightness(manager, ws, state, data)
        case "playback-toggle":
            await handle_playback_toggle(manager, ws, state, data)
        case "kill":
            await handle_kill(manager, ws, state, data)
        case "scan-devices":
            await handle_scan_devices(manager, ws, state, data)
        case "skip-forward":
            await handle_skip_forward(manager, ws, state, data)
        case "skip-backward":
            await handle_skip_backward(manager, ws, state, data)
        case _:
            await manager.send_event(
                Event(type="error", data={"message": "Unknown action"}), ws
            )
