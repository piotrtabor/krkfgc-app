# Overlays are public and read-only; every write needs a member

OBS loads overlays from a URL with no login, so overlays are public. To make that safe, they are strictly read-only. Every write to a room, whether over HTTP or realtime, must come from a signed-in member and is validated on the server. This is a deliberate change from the current app, where the PartyKit server applies any message from any client that connects.

## Considered Options

- **Overlays behind a secret token in the URL.** Rejected: overlays only show what is already on stream, so a secret would protect nothing and only make OBS setup harder.
- **Porting the current open PartyKit behaviour.** Rejected: any visitor could change what is on stream.
