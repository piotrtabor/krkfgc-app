# Realtime uses HTTP writes and Server-Sent Events

Data only flows one way. The dashboard writes through authenticated HTTP requests: a Next server action, validated with zod and saved through Payload. The server then broadcasts the change in-process. Overlays and dashboards each hold an SSE connection, the room's **feed**, that sends the room's full state on connect, followed by every update.

To keep the feed alive:

- A heartbeat comment is sent every 15 s.
- An unknown room slug still gets a 200 feed response with a "not found" event. Per the spec, a non-200 response stops EventSource from reconnecting for good (see `docs/research/realtime-and-obs.md`).
- A client-side watchdog recreates the EventSource after any permanent failure.
- Overlays always render from the latest snapshot, so OBS reloads ("Shutdown when not visible", "Refresh when scene becomes active") are harmless.

Postgres LISTEN/NOTIFY is deferred until we run more than one process.

## Considered Options

- **Keep PartyKit.** Rejected: its hosted service shut down on 23 Oct 2026, and PartyServer runs only on Cloudflare Durable Objects. That would split the deployment and require verifying Payload sessions outside Payload.
- **WebSockets through a custom Next server.** Rejected: Next route handlers can't upgrade to WebSocket. A custom server gives up standalone output, and we don't need two-way messages.
- **Pusher / Ably.** Rejected: a third-party account and token signing, for traffic one small VPS easily handles.

## Prototype result (2026-12-07): yes

The throwaway prototype (branch `prototype/obs-sse`, `prototypes/obs-sse/README.md`) was run with the server on one PC and OBS 33.0.3 (Chromium 150) on another PC on the same LAN. Tests T1–T9 passed:

- **Live updates** arrived promptly, with none skipped.
- **The overlay recovered by itself** from each of these:
  - a clean drop;
  - a silent connection ("blackhole");
  - 503 and 404 responses, which stop EventSource for good, so the watchdog had to recreate it;
  - a server crash with a 10 s outage;
  - a **real cable pull**: about 10 s after the cable was reconnected.
- **"Shutdown source when not visible"** reloads the page, and it rendered correctly from the fresh snapshot.
- **A hidden source** (eye icon or another scene) kept `document.visibilityState === "visible"` and showed no lag when shown again. The research's suspected timer throttling for hidden sources didn't occur.

During T10 (1 hour of continuous updates), the server laptop's screen turned off and the laptop went to sleep, so the server stopped answering without closing connections. That was an unplanned, longer version of the blackhole test, and the overlay recovered by itself once the server woke up.

Lessons that carry into the real implementation:

- **Heartbeats must be named events** (`event: ping`), not `:` comments. EventSource never passes comments to JavaScript, so a client watchdog can't see them.
- **A silent response sends no headers.** Next sends nothing until the first byte of the body, so a silent connection never even "opens" in the browser. Only the client watchdog can catch it; we used 2.5× the heartbeat interval.
- **Rebuild from every snapshot.** Overlays must rebuild their whole state from each snapshot. A server restart is detected by a changed boot ID, and nothing else needs to happen.
