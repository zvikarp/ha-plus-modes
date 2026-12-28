"""Cache a Jewish Calendar interval across sensor rollover and HA restarts."""

from datetime import timedelta

from homeassistant.util import dt as dt_util

CALENDAR = (
    "sensor.jewish_calendar_upcoming_candle_lighting",
    "sensor.jewish_calendar_upcoming_havdalah",
)
BUFFER = timedelta(minutes=30)


def window(hass, previous, now):
    """Keep the current window through the post-Havdalah buffer."""
    if previous and previous[0] <= now < previous[1]:
        return previous
    dates = []
    for key in CALENDAR:
        state = hass.states.get(key)
        date = dt_util.parse_datetime(state.state) if state else None
        if not date or not date.tzinfo:
            return previous
        dates.append(dt_util.as_utc(date))
    start, end = dates
    # Reject mismatched weeks while the two sensors advance independently.
    if not timedelta(0) < end - start < timedelta(days=4):
        return previous
    return start - BUFFER, end + BUFFER
