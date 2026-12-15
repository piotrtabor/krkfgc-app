# 08 Feed resilience

Status: todo
Covers: F5, F6, F7, F8, O10, D8
Depends on: 05

Overlays and dashboards recover on their own from dropped connections, restarts and expired sessions.

## What to build

- Feeds send a named `ping` event every 15 s. The Room feed client's watchdog recreates the `EventSource` after 2.5× the heartbeat with no message, and after any permanent failure (0015).
- An unknown slug and a refused connection still get a `200` with a `not-found` or `busy` event (0015, 0016).
- An overlay for an unknown slug stays transparent and starts drawing when the room is created: `createRoom` notifies feeds waiting on that slug (0048).
- Limits: `acquireFeed`, at most 30 feed connections per room and 20 per IP (0016).
- A boot ID in each snapshot; after a restart the client rebuilds from the next snapshot.
- An expired session on Save keeps the draft and opens a sign-in dialog; after signing in the member saves again (0030).

## Acceptance checks

- [ ] Unit tests with a fake EventSource: the watchdog fires after 37.5 s of silence and after an error with `readyState` CLOSED.
- [ ] Integration test: the 31st feed on a room gets `busy`.
- [ ] An overlay opened for `/r/not-yet/scoreboard` starts working after the room `not-yet` is created, without a reload.
- [ ] Restarting the app container: an open overlay recovers on its own within a minute.
- [ ] With an expired session, Save shows the sign-in dialog and the draft is still there afterwards.

## Decisions

- **The watchdog reconnects after 5 s plus a random 0–2 s** (2026-12-15), both after 37.5 s of silence and after the source closes for good. The random part spreads out the reconnects after a restart, so a server that is just starting isn't hit by every feed at once; recovery stays far under the minute of the acceptance check. It retries for as long as the page is open, so a dashboard whose session expired reconnects on its own once the member signs in again. The watchdog is a module without React (`src/realtime/`), so its unit tests drive it with a fake EventSource and fake timers. Rejected: reconnecting at once (every client in the same millisecond, in a tight loop while the proxy answers 502) and exponential backoff up to 60 s (a 30 s restart could push recovery past a minute, on stream).
- **A refused feed is told to wait 30 s** (2026-12-15). The `busy` response carries `retry: 30000`, so EventSource's own reconnect waits; the client only sets its status to `busy`, and an overlay keeps what it was drawing. A refusal should be rare: being over a limit means a leak, ghost connections from flaky Wi-Fi (a dead connection holds its slot until a `ping` write fails), a venue's shared IP, or abuse. Rejected: the browser's default delay (about 3 s, knocking all the time while over the limit) and scheduling the delay in the client (the same effect, more code).
