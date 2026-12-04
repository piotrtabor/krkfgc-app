# The music player is out of v1


v1 ships without music: no break overlay widget, no Beefweb polling and no "Remote Player" link. Today the integration needs foobar2000 and Beefweb set up with remote access and CORS on every streaming PC, which is exactly the per-station setup v1 exists to remove.

When music returns, the leading idea is a hosted, in-browser player: an audio-only browser source in OBS (with "Control audio via OBS") plays tracks served by the app, and the break overlay shows "now playing" from the same room state.

## Considered Options

- **Keep Beefweb polling from the hosted overlay.** Rejected: it keeps the per-station setup, and a page served over HTTPS calling a plain-HTTP Beefweb is blocked as mixed content.
