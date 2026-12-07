# Overlays and dashboards use separate feeds

There are two SSE feeds per room, both fed by the same in-process broadcast:
- **The overlay feed is public.** It carries only what the overlays render: the room's theme copy, the room-only settings they need, live state, asset URLs and the server time.
- **The dashboard feed requires a member session.** It carries the same data plus "last saved by / at".

A public overlay URL therefore never reveals member display names or who saved what, and when.

## Considered Options

- **One shared feed.** Rejected: it would publish member display names and save times to anyone with an overlay URL.
- **Dashboards poll instead of holding a feed.** Rejected: the dashboard needs instant "updated by someone else" notices.
