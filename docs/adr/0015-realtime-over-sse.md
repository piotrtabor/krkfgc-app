# Realtime uses HTTP writes and Server-Sent Events

Data only flows one way. The dashboard writes through authenticated HTTP requests: a Next server action, validated with zod and saved through Payload. The server then broadcasts the change in-process. Overlays and dashboards each hold an SSE stream that sends the room's full state on connect, followed by every update.

To keep the stream alive:
- A heartbeat comment is sent every 15 s.
- An unknown room slug still gets a 200 stream with a "not found" event. Per the spec, a non-200 response stops EventSource from reconnecting for good (see `docs/research/realtime-and-obs.md`).
- A client-side watchdog recreates the EventSource after any permanent failure.
- Overlays always render from the latest snapshot, so OBS reloads ("Shutdown when not visible", "Refresh when scene becomes active") are harmless.

Postgres LISTEN/NOTIFY is deferred until we run more than one process.

## Considered Options

- **Keep PartyKit.** Rejected: its hosted service shut down on 23 Oct 2026, and PartyServer runs only on Cloudflare Durable Objects. That would split the deployment and require verifying Payload sessions outside Payload.
- **WebSockets through a custom Next server.** Rejected: Next route handlers can't upgrade to WebSocket. A custom server gives up standalone output, and we don't need two-way messages.
- **Pusher / Ably.** Rejected: a third-party account and token signing, for traffic one small VPS easily handles.
