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
- A build ID in each feed message; an overlay reloads once when the server's build differs from its page's (Decisions). After a restart the client rebuilds from the next snapshot, as it already does.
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
- **The per-IP limit (20) counts only overlay feeds** (2026-12-15; narrows 0016). A venue shares one IP, and members' phones there are the unpredictable part; dashboard feeds need a sign-in, so they count only toward the room limit (30). The overlays fit: KRK FGC streams 3 stations at once and doesn't expect more than 5, so at most about 5 × 4 browser sources (2 overlays, each in 2 scenes) = 20. The IP limit stays under the room limit, so one machine can't fill a room alone. Rejected: counting every feed (4 stations' sources plus 5 phones is already over 20) and raising the limit to about 60 (one machine could take all 30 slots of a room).
- **A build ID, not a boot ID; overlays reload when it changes** (2026-12-15). Every snapshot is the room's full state, so a restart needs nothing: the next snapshot rebuilds everything. A deploy does: an OBS source stays open for days, running old code against snapshots in a new shape. The image is built with `NEXT_DEPLOYMENT_ID` set to its commit (`sha-…`, as CI tags it), Next gives the page its build in the browser (`process.env.NEXT_DEPLOYMENT_ID`; it reads `data-dpl-id` from `<html>` and removes it at once, so the attribute itself can't be read later), and each `snapshot` message carries the server's. Only snapshots need it: an overlay waiting for its room or refused as busy draws nothing, and its first snapshot reloads it. An overlay whose page build differs reloads, at most once per build ID (remembered in `sessionStorage`, against a reload loop). With no ID on either side (`pnpm dev`) nothing happens. Dashboards don't reload: it would throw away an open draft. Rejected: a boot ID (an overlay would blank on stream after every restart, for nothing) and no ID (after a deploy, OBS shows old code until someone reloads each source).
- **After signing in through the dialog, the member saves again** (2026-12-15; as 0030 says). A save that answers `unauthenticated` opens a sign-in dialog over the dashboard. It signs in through `signIn()` (so the lockout and the per-IP limit apply) with an action that sets the cookie and returns instead of redirecting, so the page and the draft stay. On success the dialog closes and asks the feed to reconnect at once (`reconnectNow()` on the watchdog) instead of waiting out its 5–7 s. The draft stays with DRAFT!, and the member clicks Save. Rejected: saving the draft on its own after the sign-in (it would land before the feed reconnects, over any save another member made in the meantime, unseen).
- **A signed-out dashboard feed answers `200` with a `signed-out` event** (2026-12-15, from the review; reverses issue 05's `401`). EventSource never shows the page a status, so after a 401 the dashboard couldn't tell "signed out" from "restarting" and said "Reconnecting…" forever. With the event, the watchdog stops retrying (issue 05's reason for the 401: a signed-out tab only waits for the member) and the dashboard opens the sign-in dialog, also when the member isn't editing; signing in reconnects. An open feed isn't cut when its session expires, so this shows on the feed's next reconnect, and Save still finds it first. Rejected: a hint in the "Reconnecting…" notice (vague, and the dialog would still wait for Save) and leaving it.
- **Found on the local production stack, fixed with tests** (2026-12-15): a page re-rendered after the dialog's sign-in action read the session from the request's old headers, so it went through /login and back and lost the drafts; members' pages now read it from the current cookies (`src/access/session.ts`). A save that gets no answer at all (a restart, a dropped network) took the dashboard down to an error page; it now keeps the draft and says to try again.
- **Every normal feed starts with `retry: 3000`** (2026-12-15, from the review). A `retry` value sticks to its EventSource, so after one `busy` every later drop would have waited 30 s; this sets the browser's usual wait back.
