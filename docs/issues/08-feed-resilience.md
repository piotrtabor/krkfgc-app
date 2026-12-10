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
