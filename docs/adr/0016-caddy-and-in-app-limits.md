# Caddy in front; abuse limits live in the app

Narrowed by issue 08 (Decisions): the per-IP limit counts only public overlay feeds; dashboard feeds count only toward the room limit.

Caddy is the reverse proxy. It obtains and renews TLS certificates automatically and streams `text/event-stream` without extra configuration. Rate and connection limits (SSE connections per room and per IP, login and write rate limits) are enforced in the app, not in the proxy.

Limits:

| Limit                      | Value                      |
| -------------------------- | -------------------------- |
| SSE connections per room   | 30                         |
| SSE connections per IP     | 20 (a venue shares one IP) |
| Login attempts per IP      | 10 / 15 min                |
| Dashboard saves per member | 60 / min                   |
| Upload size                | 10 MB                      |

A rejected SSE request still gets a 200 feed response with a "busy" event and closes, so EventSource keeps retrying.

## Considered Options

- **nginx.** Rejected: it needs buffering turned off and heartbeats to survive its 60 s read timeout. Its built-in limits answer with a 503, which permanently stops an overlay's EventSource.
- **Caddy's rate-limit plugin.** Rejected: unofficial, and it needs a custom Caddy build.
