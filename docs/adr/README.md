# Architecture decisions

## When to write an ADR

Write an ADR when a future reader, a person or an agent, would likely undo or re-argue the decision without knowing why it was made. Signals that point toward one:

1. **Surprising without context** (the strongest signal): someone reading the code would ask "why like this?" or "this looks wrong". Examples: 0057 (login limits in Payload hooks, not a documented pattern), 0055 (page loads don't extend the session).
2. **A real trade-off**: there were genuine alternatives, and the reasons for rejecting them are worth keeping, so the same options aren't explored twice.
3. **Costly to reverse**, measured by what it touches outside the code, not by how much code it touches. Rewriting code is cheap. What stays expensive: production data (a schema or format already holding real data), things others depend on (overlay URLs saved in OBS, DNS, the public repo's history), and people's habits (how members work at an event). Example: 0006 (immutable room slugs), because overlay URLs live in OBS on every station.

One strong signal is enough, and so are two weaker ones. With none, the decision goes in a `## Decisions` section of the issue it was made in (`docs/issues/`), one or two lines each with the reason. In doubt, ask: "Would someone undo this by accident if it weren't written down?"

An ADR names the options it rejected. Don't renumber or merge ADRs: code and docs cite them by number. When a later decision changes one, write a new ADR that narrows or replaces it, and say so in both.

## Index

Each ADR appears once, under its main topic.

### Foundation

- [0001](0001-payload-is-the-foundation.md) Payload is the foundation and its database is the only database
- [0012](0012-postgres-weekly-backups.md) Postgres is the database, backed up weekly
- [0013](0013-single-app-pnpm.md) One Next.js app, no monorepo yet, pnpm from day one
- [0025](0025-payload-3-stable.md) v1 is built on Payload 3.x stable, not the 4.0 beta
- [0050](0050-node-26-and-postgres-18.md) Node 26 LTS and Postgres 18, with a separate test database
- [0052](0052-unused-payload-features-removed.md) Unused Payload template features are removed
- [0053](0053-database-timeouts.md) Database calls time out instead of waiting forever

### Members and access

- [0002](0002-overlays-are-public-and-read-only.md) Overlays are public and read-only; every write needs a member
- [0004](0004-admins-accept-members.md) Admins accept members; accounts are created by an admin
- [0005](0005-any-member-runs-any-room.md) Any member can run any room
- [0024](0024-members-use-payload-admin.md) Members manage the library and themes in Payload's admin panel
- [0030](0030-sessions-last-three-days.md) Member sessions last 3 days and are refreshed by use (narrowed by 0055)
- [0046](0046-login-redirects-back.md) Signed-out visitors go to /login and back
- [0055](0055-saves-extend-the-session.md) Saves extend the session; page loads only check it
- [0056](0056-single-role-field-and-first-admin-hook.md) One role field; the first account is always an admin (narrowed by 0058)
- [0057](0057-login-limits-in-payload-hooks.md) Login limits: Payload's lockout plus a per-IP limit in auth hooks
- [0058](0058-at-least-one-admin-remains.md) At least one admin remains, checked once per operation

### Rooms and live state

- [0006](0006-readable-immutable-room-slugs.md) Rooms are addressed by a readable, immutable slug
- [0008](0008-customization-vs-live-state.md) Customization = a theme copy + room-only settings; the dashboard owns live state
- [0009](0009-draft-and-last-save-wins.md) The dashboard edits a draft; the last save wins
- [0010](0010-timer-is-an-absolute-time.md) The break timer stores an absolute time
- [0028](0028-live-state-persisted-before-broadcast.md) Live state is saved to the database before it is broadcast
- [0029](0029-rooms-page.md) The rooms page is the station setup hub
- [0035](0035-live-state-on-the-room-document.md) Live state is stored on the Room document
- [0038](0038-room-commands-are-the-only-write-path.md) Room commands are the only way to change a room
- [0047](0047-dropdowns-are-controlled.md) Dashboard dropdowns follow remote updates

### Library and themes

- [0007](0007-shared-library.md) Images and games live in a shared library; rooms select from it
- [0021](0021-uploads-served-sandboxed.md) Uploads are served sandboxed; the built-in scoreboard boxes are code
- [0022](0022-themes-are-copied-bundles.md) Themes are saved look-and-feel bundles that rooms copy
- [0034](0034-game-is-an-identity.md) A Game is the game's identity; each surface adds optional data to it

### Realtime and feeds

- [0015](0015-realtime-over-sse.md) Realtime uses HTTP writes and Server-Sent Events
- [0016](0016-caddy-and-in-app-limits.md) Caddy in front; abuse limits live in the app
- [0031](0031-public-and-member-feeds.md) Overlays and dashboards use separate feeds
- [0036](0036-full-snapshots-with-structural-sharing.md) Feeds send full snapshots; the client keeps unchanged parts and memoizes sections
- [0040](0040-overlay-app-routes-and-feeds.md) The overlay app has its own route group; feeds live under the room's URL (narrowed by 0059)
- [0059](0059-members-pages-own-root-layout.md) Members' pages and overlays have separate root layouts
- [0048](0048-unknown-slug-waits-for-the-room.md) An overlay for an unknown slug waits silently for the room

### Overlays and language

- [0017](0017-language.md) The dashboard is in English; overlays are in Polish
- [0018](0018-resolution-is-scaled-16-9.md) Overlays are designed at 1920×1080 and scaled to any 16:9 resolution
- [0019](0019-visual-parity-by-eye.md) Visual parity is checked by eye, not by pixel diff
- [0020](0020-room-urls-under-r.md) Room pages live under /r/{slug} on krkfgc.pl
- [0037](0037-the-match-display-is-the-scoreboard.md) The match display is called the scoreboard
- [0044](0044-dinish-is-the-overlay-font.md) The overlay app uses DINish, an open-license DIN font, on every device

### Hosting and operations

- [0014](0014-no-offline-mode-in-v1.md) v1 has no offline mode; VPS outages are handled by procedure
- [0023](0023-public-repo-github-actions.md) The repo is public on GitHub; Actions builds and deploys
- [0026](0026-minimal-free-monitoring.md) Monitoring is minimal and free
- [0042](0042-test-hostname-then-cutover.md) The app runs on a test hostname until a planned cutover to krkfgc.pl
- [0043](0043-vps-rebuilt-from-a-scripted-image.md) The VPS is rebuilt from a fresh Ubuntu 26.04 image and set up by a committed script
- [0045](0045-test-hostname-is-test-krkfgc-pl.md) The test hostname is test.krkfgc.pl

### Repo, process and tests

- [0027](0027-private-seed-data-and-agent-docs.md) Private content stays out of the public repo; agent docs are committed
- [0039](0039-integration-tests-on-real-postgres.md) Server code is tested against a real Postgres in Docker
- [0041](0041-issues-are-markdown-files.md) Issues are Markdown files in the repo
- [0049](0049-first-slice-is-local.md) The first slice runs locally; sign-in and deployment follow
- [0051](0051-american-spelling-checked-by-cspell.md) American English spelling, checked by cspell
- [0054](0054-test-database-reset-before-each-run.md) The test database is reset before each run

### Left out of v1

- [0003](0003-music-player-deferred.md) The music player is out of v1
- [0011](0011-no-event-entity-in-v1.md) v1 has no Event entity
- [0032](0032-webpage-localizes-its-own-collections.md) v1 sets up no content localization; the webpage localizes its own collections
- [0033](0033-visual-hud-layout-editor-after-v1.md) A visual HUD layout editor comes after v1
