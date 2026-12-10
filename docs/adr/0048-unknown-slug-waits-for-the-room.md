# An overlay for an unknown slug waits silently for the room

An overlay page opened for a slug that has no room shows a fully transparent page and keeps its feed open. The feed answers `200` with a "not found" event (0015), so `EventSource` keeps the connection. When the room is created, Room broadcast sends its state to feeds already waiting on that slug, and the overlay starts drawing without an OBS reload.

The page shows no error text. In this use case a blank overlay is enough feedback that the room doesn't exist yet: streamers set up OBS before the event and see the blank source, and the rooms page lists the correct overlay URLs to copy.

This is PRD requirement O10.

## Considered Options

- **Show a visible "room not found" message.** Rejected: an overlay is composited onto the live stream, so the message could end up on air.
- **Respond `404` and let the streamer reload OBS after creating the room.** Rejected: a non-200 response stops `EventSource` reconnecting for good (0015), so every early setup would need a manual refresh.
