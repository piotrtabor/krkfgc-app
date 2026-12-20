# PRD: KRK FGC hosted overlay (v1)

Status: draft, 2026-12-07. Terms are defined in `GLOSSARY.md`. Decisions and the options they rejected are in `docs/adr/`. The module map is `docs/module-map.md`. Features deferred past v1 are in `docs/deferred.md`. The original brief is `docs/brief.md`.

Each requirement has an ID (e.g. `D3`). The issues are Markdown files in `docs/issues/` (0041). Every issue lists the IDs it covers, and every ID is covered by at least one issue.

## Problem

KRK FGC (the Kraków fighting game community) streams its offline events with OBS. Today every streaming station runs its own copy of the overlay app (Next.js + PartyKit): someone has to clone the repo, install Node, write a `.env` file and start two dev servers on each PC before the event. State lives in memory, so a restart loses names and scores. Any client that can connect can change what is on stream. Games, logos, titles, tips and themes are hardcoded, so adding a game or a theme needs a developer and a code change. `docs/current-overlay.md` describes the current app and its known bugs.

## Solution

One app, hosted on a VPS at `krkfgc.pl`, built on Payload 3 inside Next.js with Postgres (ADRs 0001, 0012, 0025). Members sign in and create **rooms**, usually one per station. A room has its own customization (a copy of a theme plus room-only settings) and its own live state. A member controls the live state from any device on the room's dashboard. OBS loads the room's public, read-only scoreboard and break overlays by URL, and they update in realtime over Server-Sent Events. Games, logos, marquee images and box images live in a shared library that members manage in Payload's admin panel. A station needs only OBS and two URLs.

## Users

- **Member**: a volunteer who sets up stations and runs the dashboard during an event. Uses a laptop or a phone.
- **Admin**: a member who also creates, promotes and removes members.
- **Viewer**: watches the stream. Sees only the overlays, through OBS.

## Requirements

### Members and sign-in (M)

- **M1** A member signs in at `/login` with email and password. There is no self-registration and no email sending (0004).
- **M2** Only an admin can create, promote or remove members, in `/admin`. The users collection's `create` access checks the admin role. The first admin comes from Payload's create-first-user screen (0004).
- **M3** Each member has a display name, set by the admin who creates the account (0009).
- **M4** Only admins can see the Members collection in `/admin` (0024).
- **M5** A session lasts 3 days and every save extends it; page loads only check it (0030, 0055).
- **M6** An account locks for 10 minutes after 10 failed logins; login attempts are also limited to 10 per IP per 15 minutes (0016, 0030).
- **M7** Members' pages (`/rooms`, customization, dashboard) send a signed-out visitor to `/login` and back afterwards. `next` must be a local path (0046).
- **M8** An admin makes a one-time link for a member to set their own password: an invite (7 days) or a reset (1 hour). The admin sends it by hand; the app sends no email (issue 18).

### Rooms (R)

- **R1** The rooms page (`/rooms`) lists every room with its name, slug, creator and theme name (0029).
- **R2** Each room on the list links to its dashboard and its customization, and shows both overlay URLs with a copy button and an OBS hint: a browser source sized to the room's resolution (0029).
- **R3** The list shows a warning badge on a room whose marquee images are shorter than its resolution's height (0018, 0029).
- **R4** Any member creates a room with a name, a slug and a starting theme (default: bijatyki). The slug is readable, unique and validated (0006, 0022).
- **R5** A room's slug never changes. Any member can rename the room (0005, 0006).
- **R6** Only the room's creator or an admin can delete a room (0005).
- **R7** Any member can open any room's dashboard and customization (0005).

### Customization (C)

- **C1** The customization page (`/rooms/{slug}/customize`) edits the room's theme copy: break gradient (2 colors), text color, main logo, scoreboard boxes (built-in boxes with 8 colors, or 3 box images), marquee images (at least one), tips, and overlay texts (default break message, timer prefix, tips heading, footer) (0022, 0017).
- **C2** It edits the room-only settings: resolution (16:9, default 1920×1080) and which games, title presets and scoreboard logos the dashboard offers (0008, 0018).
- **C3** Edits are a draft until Save. Saving updates the room's overlays live (0008).
- **C4** Colors accept only strict hex values (0021).
- **C5** A member loads a theme into the room, which copies its values; later changes to the theme don't affect the room (0022).
- **C6** A member saves the room's look as a new theme or overwrites an existing one ("Save as theme") (0022).
- **C7** Customization warns, without blocking, when a marquee image is shorter than the room's resolution (0018).

### Themes (T)

- **T1** Members list, edit and delete themes in `/admin` (0022, 0024).
- **T2** The bijatyki and krashout themes are seeded to reproduce today's look and can't be deleted (0022).
- **T3** Theme validation uses the same rules as customization (C1, C4).

### Library (L)

- **L1** Members add and edit games in `/admin`: name, short code, dashboard screenshot and HUD layout numbers (all required in v1). A new game needs no developer and no deploy (0007, 0034).
- **L2** Members add and edit logos, marquee images and box images in `/admin` (0007, 0024).
- **L3** Deleting a library item that a room or theme uses is blocked, and the message lists who uses it (0007).
- **L4** Editing a library item reaches every room that uses it live. Asset URLs carry a content version, so caches are never stale (0007).
- **L5** Uploads are at most 10 MB. SVG is allowed (0016, 0021).
- **L6** Every uploaded file is served with `Content-Security-Policy: sandbox` and `X-Content-Type-Options: nosniff` (0021).

### Dashboard (D)

- **D1** The dashboard (`/r/{slug}/dashboard`) has a scoreboard tab: game (from the room's games), title with a pick from the room's title presets, P1 and P2 names, P1 and P2 scores (≥ 0), scoreboard logo (from the room's logos) (0008).
- **D2** On a desktop (≥ 1024 px) the scoreboard tab shows a WYSIWYG preview: the game's screenshot behind the themed scoreboard boxes, with the inputs on top. On a phone it is a plain form (current app).
- **D3** The dashboard has a break tab: show message, message type (default, custom, timer), custom line above + text, timer HH:MM + "tomorrow", show tips (0008).
- **D4** Edits are a local draft until Save. The DRAFT! indicator shows while a tab has unsaved edits. Undo returns to the last saved state, Reset clears the tab, and Swap names swaps the names but not the scores (0009).
- **D5** A save replaces the whole tab. The last save wins. An update from someone else never overwrites an open draft (0009).
- **D6** Each tab shows "Last saved by {display name} · {time ago}". When someone else saves while the dashboard is open, the line is highlighted and a toast appears (0009).
- **D7** The timer's HH:MM + "tomorrow" is converted on the server to an absolute time in Europe/Warsaw, and that is what is stored (0010).
- **D8** If the session has expired, Save keeps the draft and opens a sign-in dialog; after signing in the member saves again (0030).
- **D9** A member makes at most 60 saves per minute; a rejected save tells the member to wait (0016).
- **D10** The dashboard and admin UI are in English (0017).
- **D11** Dropdowns (game, title preset) follow remote updates when the tab has no draft (fixes current bug 6; 0047).
- **D12** Plus and minus buttons next to each score change the draft, for touch devices. A score never goes below 0 (issue 17).

### Members' pages look (U)

- **U1** Members' pages (`/login`, `/rooms`, dashboard, customization) use shadcn/ui components with minimal Tailwind.
- **U2** They share one layout: a header with the logo and page title, and a footer with links to `krkfgc.pl` and `lll@krkfgc.pl`. Dark by default; a first visit follows the system theme (issue 16).
- **U3** They work on a phone (from 375 px wide) and on a laptop.
- **U4** Overlays don't load the members' pages' CSS; their page stays transparent (0018).

### Overlays (O)

- **O1** The scoreboard overlay (`/r/{slug}/scoreboard`) is public and read-only. It shows the P1 and P2 scoreboard boxes with names and scores, the title box and the scoreboard logo, placed by the current game's HUD layout, on a transparent page (0002, 0037).
- **O2** The scoreboard boxes are either the built-in boxes colored by the theme or the theme's three box images (0021, 0022).
- **O3** The break overlay (`/r/{slug}/break`) is public and read-only. It shows the marquee (theme images, repeated to fill the width), the mask with the theme gradient, the main logo, the break message, the tips and the footer.
- **O4** A timer break message counts down to its stored time, corrected for the difference between the overlay's clock and the server's; at zero it falls back to the default message (0010).
- **O5** Tips rotate every 20 s with a cross-fade (fixes current bug 5).
- **O6** Overlays are designed on a 1920×1080 canvas and scaled evenly to the room's resolution (0018).
- **O7** Overlay text is in Polish by default and comes from the theme's overlay texts (0017).
- **O8** Overlays match today's layout, font, colors, positions and animations, except for the fixed bugs and the removed music widget (0019).
- **O11** The overlay app uses DINish (OFL, self-hosted) on every device, tuned in width and weight to match today's Bahnschrift. No Windows font is shipped (0044).
- **O9** A score-only save doesn't restart the marquee or the tip rotation (0036).
- **O10** An unknown slug shows an empty transparent page that starts working as soon as the room is created, without an OBS reload (0015, 0048).

### Realtime feeds (F)

- **F1** Each room has a public overlay feed (`/r/{slug}/feed`) and a members-only dashboard feed (`/r/{slug}/dashboard/feed`), both SSE (0015, 0031, 0040).
- **F2** A feed sends the full snapshot on connect and after every change (0036).
- **F3** The overlay feed carries only what overlays render; it never includes member display names or save times (0031).
- **F4** A save is written to Postgres before it is broadcast. Live state survives restarts and deploys and never resets on its own (0028).
- **F5** Feeds send a named `ping` event every 15 s. The client watchdog recreates the connection after 2.5× the heartbeat with no message, and after any permanent failure (0015).
- **F6** An unknown slug and a refused connection still get a 200 response with a `not-found` or `busy` event, so EventSource keeps retrying (0015, 0016).
- **F7** At most 30 feed connections per room and 20 per IP (0016).
- **F8** A server restart is detected by a changed boot ID; the client simply rebuilds from the next snapshot (0015).
- **F9** Rooms can be changed only through Room commands: Payload's REST API denies writes to rooms (GraphQL is disabled, 0052), and `/admin` shows rooms read-only to admins (0038).

### Operations (P)

- **P1** The app runs in Docker Compose on the existing Hetzner CPX32 VPS (4 vCPU, 8 GB RAM, Ubuntu 26.04, set up by `ops/vps/setup.sh`) with Postgres, behind Caddy with automatic TLS. We control `krkfgc.pl`'s DNS (0012, 0016, 0043).
- **P8** The public hostname is one setting (Payload's server URL, Caddy's site, the overlay URLs on the rooms page). Development and testing use `test.krkfgc.pl`, not `krkfgc.pl` (0042, 0045).
- **P2** CI runs lint, typecheck and tests on every push. Every push to `main` builds a Docker image and pushes it to GHCR. Deploys are manual (`workflow_dispatch`) over SSH. No deploys during events (0023).
- **P3** Every Wednesday night the database and the media volume are backed up to a Hetzner Storage Box, keeping 8 weeks. The backup job pings a dead-man's switch (0012, 0026).
- **P4** `/api/health` checks the database; a free external monitor checks it every 5 minutes and emails on failure (0026).
- **P5** The first deploy seeds the library and the two themes from `seed/seed-data.local.json` (gitignored, real tips) or `seed/seed-data.example.json` (placeholders) (0027).
- **P6** `/` redirects to the Discord invite (0020).
- **P7** The repo has `AGENTS.md` with a one-line `CLAUDE.md` pointing to it (0027).
- **P9** On a hostname other than `krkfgc.pl`, such as `test.krkfgc.pl`, `/` redirects to `/rooms` (issue 17).

## Release criteria

v1 is ready for its first event when all requirements are met and:

- **X1** Visual parity is checked by eye: 7 games × 2 themes on the scoreboard overlay and the break overlay per theme, side by side with the old app showing the same state (0019).
- **X2** A backup has been restored once on a clean database (0012).
- **X3** A load test on the real VPS holds about 10 rooms × 30 overlay feeds (about 300) plus steady dashboard saves, with acceptable CPU, memory and update latency.
- **X4** Plan B is documented: how to run the old local app on a station if the VPS is unreachable. It stays documented for one release cycle (0014).
- **X5** A pre-event checklist exists: each station opens its overlays early and checks they update (0014).
- **X6** `krkfgc.pl`'s `A` record is moved from the friend's redirect server to the VPS, and `/` still redirects to the Discord invite afterwards (0020, 0042).

## Implementation decisions

The module map (`docs/module-map.md`) is the design. In short:

- **Room commands** are the only write path to a room. Each authorizes, rate-limits, validates with zod, saves through Payload's Local API, then broadcasts. Errors are returned as values (0038).
- **Snapshot** builds what a feed sends, per audience (overlay or dashboard), from one read of the room document with its library items (0035).
- **Room broadcast** keeps an in-process registry of feed connections. LISTEN/NOTIFY is deferred until there is more than one process (0015).
- **Live state** and **Theme** are pure modules shared by the server and the browser, so their rules exist once.
- **Limits** keeps counters in memory (one process).
- **Room feed client** wraps EventSource with the watchdog, clock-offset estimation and structural sharing (0036).
- **Dashboard draft** is a pure reducer under a React hook.
- Live state lives on the Room document as two groups, `liveScoreboard` and `liveBreak` (0035).
- Routes: `(overlays)` and `(members)` route groups, each with its own root layout (0059); Payload's `(payload)` group for `/admin` and `/api` (0020, 0040).
- One Next.js app, pnpm, no monorepo (0013). No Payload localization (0032).

## Testing decisions

- Vitest. Pure modules get unit tests; modules that talk to Payload get integration tests against a real Postgres in Docker, locally and as a CI service container. Each test creates its own rooms with unique slugs (0039).
- Specific integration tests named by ADRs: a scoreboard save and a customization save racing on the same room both survive (0035); `PATCH /api/rooms/:id` as a member returns 403 (0038); a score-only change doesn't restart the tips or the marquee (0036, renderer test).
- One Playwright test for the first slice (a save on the dashboard appears on the scoreboard overlay). More end-to-end tests are decided per issue (0039).
- Visual parity (X1) and the load test (X3) are manual or scripted runs against a deployed app.

## Out of scope

See `docs/deferred.md`. In short: music player, Discord login, email, stale-save rejection, the Event entity, monorepo, offline mode, LISTEN/NOTIFY, non-16:9 overlays, the visual HUD layout editor, live preview in customization, separate P1/P2 colors, and the webpage, CMS content, timetable, Discord bot and info screen.

## Open questions

Resolved one at a time with the user; each answer is folded into the requirements above.

1. ~~Font~~ Decided: DINish everywhere (0044, O11).
2. ~~Where issues live~~ Decided: Markdown files in `docs/issues/` (0041).
3. ~~VPS~~ Answered: an existing 8 GB Hetzner VPS; DNS for `krkfgc.pl` is ours (P1).
4. ~~What runs there today~~ Answered: a hobby project on the VPS, to be removed; we own `krkfgc.pl` and manage its DNS; today it points at a friend's redirect server. Test on another hostname, cut over before the first event (0042, P8, X6). The VPS was rebuilt with Docker (0043). The test hostname is `test.krkfgc.pl`, one `A` record we add (0045).
