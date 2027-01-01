# v1 module map

Step 6 of the plan (`docs/brief.md`). It names the deep modules of the v1 app, their interfaces and the seams between them, and maps every v1 feature to a module. Terms come from `GLOSSARY.md`; "module", "interface", "seam", "adapter" and "depth" are used as in the codebase-design skill.

## Shape in one picture

```
 Next.js pages / server actions / route handlers   (thin adapters, no rules)
   │ commands                        │ feeds                        │ reads
   ▼                                 ▼                              ▼
 ┌──────────────┐  notify(slugs)  ┌──────────────┐  load(slug)  ┌──────────────┐
 │ Room         │ ──────────────▶ │ Room         │ ───────────▶ │ Snapshot     │
 │ commands     │                 │ broadcast    │              │ (read model) │
 └──────┬───────┘                 └──────────────┘              └──────┬───────┘
        │ validate with                                                │ uses
        ▼                                                              ▼
 ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          Payload Local API
 │ Live state   │  │ Theme        │  │ Limits       │          (Postgres)
 │ (pure)       │  │ (pure)       │  │ (in-memory)  │
 └──────────────┘  └──────────────┘  └──────────────┘

 Browser:  Room feed client ──▶ Overlay renderer   /   Dashboard draft
```

Writes go one way: **page → room commands → Postgres → broadcast → snapshot → every feed** (ADRs 0015, 0028). Nothing else writes to a room or publishes to a feed.

## Modules

### 1. Room commands (server) — `src/rooms/commands.ts`

The only way to change a room. Each command authorizes, checks limits, validates, saves through Payload, then notifies broadcast.

Interface:

```ts
saveScoreboard(actor, slug, input)        saveBreak(actor, slug, input)
saveCustomization(actor, slug, input)
loadTheme(actor, { name })           saveAsTheme(actor, slug, { name, overwrite })
createRoom(actor, { name, slug, themeId? })
renameRoom(actor, slug, name)        deleteRoom(actor, slug)
// each → { ok: true, snapshot } | { ok: false, error: 'unauthenticated' | 'forbidden' | 'invalid' | 'rate-limited' | 'not-found' | 'slug-taken' | 'name-taken', details? }
```

Hides: the save-then-broadcast order (0028); whole-tab replacement and "last saved by / at" (0009); timer conversion (0010, via Live state); copy-on-load of themes (0022); creator-or-admin delete (0005); slug rules and immutability (0006); per-member save limit (0016). Server actions and the customization page call it and do nothing else. Errors are values, not throws, so the UI maps them without try/catch.

### 2. Snapshot (read model, server) — `src/rooms/snapshot.ts`

Interface: `loadSnapshot(slug, audience: 'overlay' | 'dashboard') → Snapshot | null`.
Hides: joining the room with its theme copy and library items, content-versioned asset URLs (0007), server time, and dropping member names and save times from the overlay audience (0031). The join reads through Payload; the projection `toSnapshot(roomDoc, audience)` is a pure function under it and is where most tests go.

### 3. Room broadcast (server) — `src/realtime/broadcast.ts`

Interface:

```ts
openRoomFeed({ slug, audience, ip, member? }) → Response   // an SSE response
notifyRoomsChanged(slugs: string[]) → void
```

Hides: in-process subscriber registry, snapshot-on-connect and per-update (calls Snapshot), 15 s heartbeat, the 200 "not-found" and "busy" events (0015, 0016), per-room and per-IP connection caps (via Limits), cleanup on disconnect. The two route handlers (overlay feed, dashboard feed) are thin adapters; the dashboard feed's also answers a signed-out request with a 401 (issue 05). LISTEN/NOTIFY (deferred, 0015) would replace the registry inside this module without changing its interface, so there is no port today.

### 4. Live state (pure, shared) — `src/live-state/`

Interface: zod schemas `ScoreboardInput` and `BreakInput` (what the tabs save), the `BreakState` type (what a room stores) with `DEFAULT_BREAK`, and the operations `timerTarget({ hh, mm, tomorrow }, now) → ISO instant` (Europe/Warsaw), its inverse `timerInputs(target, now)`, `toBreakState(input, now)` (rejects a timer that has passed), and `countdown(target, serverNow) → { h, m, s } | 'done'`.
Hides: field limits, the timer's time-zone and DST rules. Used by Room commands on the server and by Dashboard draft and Overlay renderer in the browser, so the rules exist once.

### 5. Theme (pure, shared) — `src/themes/`

Interface: zod schema `ThemeValues` (strict hex colors, 0021; at least one marquee image; built-in boxes or three box images), `themeValuesFromDoc(doc)` (a theme or a room's copy, as Payload stores it, in `ThemeValues` shape), `ThemeName`, `isSeededTheme(name)`.
Hides: what a theme contains (0022) and the guarantee that a color can never carry CSS. Room commands, the customization form and the Themes collection validation all use it.

### 6. Limits (server, in-memory) — `src/limits/`

Interface: `rateLimit(bucket, key) → { ok } | { ok: false, retryAfterS }` for the buckets `login`, `save`; `acquireFeed({ slug, ip, audience }) → release | 'busy'`: every feed counts toward its room's limit, only overlay feeds toward the per-IP limit (issue 08).
Hides: the numbers in 0016, the sliding windows and the counters. One process, so memory is the store (0015).

### 7. Members & access (server) — `src/access/`

Interface: `currentMember(headers) → Actor | null` (checks only); for pages `memberOrLogin(path)`, which redirects a signed-out visitor to `/login?next=` (0046); for server actions `actingMember()`, which also extends the session (0030, 0055); `signIn(credentials, headers)` behind `/login`; `makePasswordLink(actor, { userId, kind })` for admins, `passwordLinkOwner(token)` and `setPassword({ token, password })` behind `/set-password/<token>` (issue 18); `safeNext(next)`; collection access functions `adminsOnly`, `membersOnly`, `publicRead`; `canDeleteRoom(member, room)`.
Hides: Payload auth calls, roles (0004), the users-collection `create` trap, lockout settings, session refresh.

### 8. Library (Payload collections + hooks) — `src/collections/library/`

Collections: Games, Logos, MarqueeImages, BoxImages, GameScreenshots (0007, 0034). Games hold name, short code, dashboard screenshot and HUD layout numbers (required in v1).
Interface (beyond Payload's own): `findUsages(payload, collection, id, { req?, blockingOnly? }) → [{ collection, id, name }]` (every user of the item: rooms, themes, games; `req` reads inside a hook's transaction; `blockingOnly` leaves out fields that don't block a delete, such as a room's offer lists), `assetUrl(doc) → string` (content-versioned).
Hides: the `beforeDelete` in-use block and its message, the `afterChange` hook that finds affected rooms and calls `notifyRoomsChanged` (live library edits, 0007), upload size and type rules (0016, 0021). Managed in `/admin` (0024).

### 9. Overlay renderer (browser) — `src/overlays/`

Interface: `<ScoreboardOverlay snapshot />`, `<BreakOverlay snapshot serverNow />`, both inside `<Canvas resolution>` which scales the 1920×1080 canvas (0018).
Hides: HUD layout → positions, built-in boxes drawn from theme colors (0021), marquee repetition, tip rotation, countdown display. Sections (marquee, tips, scoreboard boxes, countdown) are memoized on their slice of the snapshot, so a scoreboard save never restarts the marquee or the tip rotation. Pure render from a snapshot, so OBS reloads are harmless (0015) and the dashboard's desktop preview reuses `<ScoreboardOverlay>`.

### 10. Room feed client (browser) — `src/realtime/client.ts`

Interface: `useRoomFeed(slug, audience, initial, onSnapshot, onSignedOut) → { snapshot, status: 'connecting' | 'live' | 'not-found' | 'reconnecting' | 'busy' | 'signed-out', serverOffset, reconnectNow }`. Feed messages are `{ snapshot, serverTime, build }`; `serverOffset` (null until the first message) turns this clock into the server's. Each snapshot reuses the previous one's equal parts (`replaceEqualDeep`, 0036).
Hides: EventSource, the watchdog (`watchFeed`, `src/realtime/watchdog.ts`) that recreates it after a permanent failure or 2.5 heartbeats of silence and stops while signed out, the overlay's reload when the server's build changes, clock-offset estimation from server time (0010), and **structural sharing**: each new snapshot reuses the previous snapshot's objects wherever they are deep-equal, so unchanged parts keep their identity and memoized overlay sections skip re-rendering. Used by both overlays and the dashboard.

### 11. Dashboard draft (browser) — `src/dashboard/draft.ts`

Interface: `useDashboard(slug, initial, actions) → { status, scoreboard, break }`, one feed and a draft per tab, each `{ shown, isDraft, edit, undo, save, errors, message, lastSave, lastSaveIsNew }` (the scoreboard adds `reset`, `swapNames`, `stepScore`, `games`, `logos`, `titlePresets`, and `preview`: `previewSnapshot(snapshot, draft)` in `src/dashboard/preview.ts`, what the desktop preview draws). The reducers are `draftReducer` and `breakDraftReducer` in `src/dashboard/draft.ts`.
Hides: the draft that incoming updates never overwrite (0009), the toast/highlight trigger, mapping command errors (rate-limited, invalid), and keeping the draft through an expired session with the sign-in dialog (0030). A pure reducer underneath carries the rules and the tests.

### Thin parts (no rules of their own)

- **Pages and routes** — `src/app/`: `(overlays)` group with its own root layout: `/r/[slug]/scoreboard`, `/r/[slug]/break`, `/r/[slug]/feed` (overlay). `(members)` group with its own root layout, Tailwind and shadcn (0059): `/r/[slug]/dashboard`, `/r/[slug]/dashboard/feed` (dashboard), `/rooms`, `/rooms/[slug]/customize`, `/login`. `(payload)` group: `/admin`, `/api`. `/api/health`. `/` redirects to `/rooms` on any hostname but `krkfgc.pl` (P9); there it is a 404 until issue 15 sends it to Discord (0020, 0032).
- **Rooms collection** — `src/collections/Rooms.ts`: slug, name, createdBy, resolution, theme copy, room-only settings, scoreboard and break live state, last saved by/at per tab. Access: read by members only; writes only through Room commands (`overrideAccess` inside them).
- **Themes collection** — `src/collections/Themes.ts`: validated by Theme; seeded themes can't be deleted.
- **Upload headers** — the `CSP: sandbox` and `nosniff` headers on every upload file response (0021).
- **Health** — `/api/health` with a DB check (0026).
- **Seed** — `seed/` script: library and the two themes, preferring the local file (0027).

## Seams and how each is tested

| Seam                                                                           | Adapters        | Test approach                                                                                                                                  |
| ------------------------------------------------------------------------------ | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Payload Local API on Postgres (used by Room commands, Snapshot, Library hooks) | one: Postgres   | Integration tests against a real Postgres in Docker (local and a CI service container). No fake repository: it would be a single-adapter seam. |
| Broadcast registry                                                             | one: in-process | Tested through `openRoomFeed` + `notifyRoomsChanged`, reading the SSE body.                                                                    |
| Clock (`now`)                                                                  | real, fixed     | Passed into Live state and Limits functions; tests pass a fixed time.                                                                          |
| EventSource (browser)                                                          | real, fake      | `watchFeed` takes an EventSource factory; tests drive a fake to check the watchdog.                                                            |
| Pure modules (Live state, Theme, `toSnapshot`, draft reducer)                  | —               | Plain unit tests through their interfaces.                                                                                                     |

The visual parity check (0019) and the load test (step 7) are manual or scripted runs against a deployed app, not unit tests.

## Feature → module

| v1 feature                                                                                       | Module(s)                                     |
| ------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| Sign in, 3-day sessions, lockout, login rate limit                                               | Members & access, Limits                      |
| Admins create, promote, remove members; members hidden from non-admins                           | Members & access (Payload admin)              |
| Rooms page: list, create, delete, copy URLs, OBS hint, image-height warning                      | Pages, Room commands, Snapshot                |
| Rename room; immutable slug                                                                      | Room commands                                 |
| Customization: theme fields, room-only settings, resolution, Save                                | Room commands, Theme, Pages                   |
| Load theme into room; Save as theme; seeded themes protected                                     | Room commands, Theme, Themes collection       |
| Manage themes and library in `/admin`                                                            | Themes collection, Library                    |
| Delete blocked while in use, with who uses it                                                    | Library                                       |
| Library edits reach rooms live                                                                   | Library → Room broadcast                      |
| Dashboard scoreboard tab: game, title + presets, names, scores, scoreboard logo, desktop preview | Dashboard draft, Overlay renderer, Live state |
| Dashboard break tab: message type/text, timer, tips toggle                                       | Dashboard draft, Live state                   |
| Save / Undo / Reset / Swap / DRAFT!; last save wins; "last saved by"; toast                      | Dashboard draft, Room commands                |
| Expired session keeps draft, sign-in dialog                                                      | Dashboard draft, Members & access             |
| Scoreboard overlay; break overlay; marquee, tips, countdown                                      | Overlay renderer, Live state                  |
| Scaling to the room's resolution                                                                 | Overlay renderer                              |
| Realtime updates, reconnects, not-found/busy, heartbeat                                          | Room broadcast, Room feed client              |
| Overlay feed hides member data                                                                   | Snapshot                                      |
| Save persisted before broadcast; state survives restarts                                         | Room commands                                 |
| Per-room / per-IP feed caps; save rate limit                                                     | Limits, Room broadcast, Room commands         |
| Uploads sandboxed, 10 MB cap                                                                     | Upload headers, Library                       |
| Health check                                                                                     | Health                                        |
| First-deploy seed with private tips                                                              | Seed                                          |
| Backups, uptime monitor, deploy                                                                  | Ops (compose, Actions) — no app module        |
