# 01 Scoreboard on stream, locally

Status: in progress
Covers: R4 (basic), D1 (names and scores), F1 (overlay feed), F2, F4, O1 (boxes, names, scores), O6, P2 (CI part), P5, P7
Depends on: nothing

The tracer bullet (0049). A member types names and scores on a plain dashboard, presses Save, and the scoreboard overlay in a browser (or OBS on the same machine) updates. It runs only on a developer machine. Sign-in comes in 02, deployment in 03.

## What to build

- The app skeleton: Payload 3 inside Next.js, pnpm, one app (0001, 0013, 0025). Postgres in Docker Compose for development and for tests (0039).
- `AGENTS.md` and a one-line `CLAUDE.md` pointing to it (0027).
- The Rooms collection with `liveScoreboard` (0035), a minimal Games collection (name, short code, HUD layout numbers, dashboard screenshot; 0034) and a minimal Themes collection.
- The seed script: games and the bijatyki and krashout themes, from `seed/seed-data.local.json` if present, otherwise `seed/seed-data.example.json` (0027).
- Live state: the `ScoreboardState` zod schema and its defaults.
- Room commands: `createRoom` (name, slug, theme bijatyki by default; slug readable, unique and validated, 0006) and `saveScoreboard` (P1/P2 names and scores ≥ 0). Saves go to Postgres before the broadcast (0028). Commands take an `actor`. Until 02 it is a fixed `devMember()`.
- Snapshot: `toSnapshot(roomDoc, 'overlay')` and `loadSnapshot`.
- Room broadcast: `openRoomFeed` and `notifyRoomsChanged`; `/r/{slug}/feed` sends the full snapshot on connect and after every change (0015, 0036, 0040).
- Room feed client: a basic `useRoomFeed` (no watchdog yet, that is 08).
- A bare `/rooms` page with a create-room form and links to each room (the real rooms page is 04).
- `/r/{slug}/dashboard`: a plain form with P1/P2 names and scores and Save.
- `/r/{slug}/scoreboard`: `<ScoreboardOverlay>` inside `<Canvas>`, built-in boxes coloured by the theme, placed by the game's HUD layout, transparent background, scaled from 1920×1080 (0018). The room shows the first seeded game until game choice arrives in 05.
- CI in GitHub Actions: lint, typecheck and tests on every push, with a `services: postgres` container (0023, 0039).

## Acceptance checks

- [x] `pnpm dev` with Docker running starts the app; the seed fills games and both themes.
- [x] A room can be created on `/rooms`; a duplicate or badly formed slug is rejected with a message.
- [x] Saving names and scores on the dashboard updates an open scoreboard overlay within a second, without a reload.
- [x] After restarting the app, the overlay shows the last saved names and scores.
- [x] Unit tests: `ScoreboardState`, `toSnapshot`. Integration tests against Postgres: `createRoom`, and `saveScoreboard` persists before it notifies feeds.
- [x] One Playwright test: a save on the dashboard appears on the scoreboard overlay (0039).
- [ ] CI is green on GitHub.

## Notes from building it

- Games don't have the dashboard screenshot field yet; it arrives with the preview (06) and the library (09).
- Toolchain: Node 26, Postgres 18, a separate `krkfgc_test` database, dev Postgres on host port 5433 (0050).
- The overlay uses a generic font until DINish (12).
- Payload creates the schema automatically in development (`push`). Production needs Payload migrations: set them up in 03.
