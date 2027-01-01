# Planning progress

The plan follows the process in `docs/brief.md`. Read this file first when you pick up the work in a new session.

| Step                    | Status                                                                                                                                  | Output                                         |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 1. Read `../overlay`    | Done; user confirmed 2026-12-04                                                                                                         | `docs/current-overlay.md`                      |
| 2. Grilling (with docs) | Done; frontier empty, user confirmed shared understanding                                                                               | ADRs 0001–0034, `docs/deferred.md`             |
| 3. Research             | Done for all decisions so far                                                                                                           | `docs/research/*.md`                           |
| 4. Domain modeling      | Done: every decision has an ADR naming its rejected options; ADR terms are in the glossary                                              | `GLOSSARY.md`, `docs/adr/`                     |
| 5. Prototype            | Done 2026-12-07: verdict **yes** (T1–T10 passed in OBS 33.0.3 over LAN; T10 turned into an unplanned server-sleep test, also recovered) | branch `prototype/obs-sse`; result in ADR 0015 |
| 6. Codebase design      | Done 2026-12-07: every v1 feature maps to a module; four design choices reviewed one by one (ADRs 0035–0040)                            | `docs/module-map.md`                           |
| 7. PRD + issues         | Done 2026-12-10: 15 issues approved (16 added 2026-12-12). Building: 01–14, 16 and 17 done; 18, 15 left                                 | `docs/PRD.md`, `docs/issues/` (0041, 0049)     |

## Where we stopped (2027-01-01): issue 17 done and deployed

`main` at `6710f64` (PR #27) is deployed to test.krkfgc.pl, and the user checked both parts there: `/` goes to `/rooms`, and the + and − buttons change the scores on a phone. Decisions are in issue 17's `## Decisions`. The ones a later issue builds on:

- `/` is a route handler, `src/app/route.ts`. On `krkfgc.pl` it answers 404 until issue 15 makes it the Discord redirect.
- The buttons dispatch `stepScore` in the draft reducer. On a phone they sit on both sides of the score; on a desktop they are a row under the preview.

**Next: issue 18** (invite and reset links), with `/slice 18`, then 15.

Small things left over:

- Bug, from the 2026-12-19 event: `ops/prod/restic.sh` and the restore step in `docs/ops/backups.md` mount the media volume at `/media`. If the volume is empty, Docker copies the image's own root-owned `/media` folders into it, and every upload then fails with a permission error. Fixed by hand on the VPS; the permanent fix is a mount path that doesn't exist in those images.
- The rooms `load-01` … `load-10` are on test.krkfgc.pl. A later load test reuses them; delete them in `/admin` before the cutover (15).

## Earlier (2026-12-31): issue 14 done, the load test passed

`main` at `c51096e` is deployed to test.krkfgc.pl. The 15-minute run held 290 overlay feeds with no drops and no missed updates (p95 238 ms from click to overlay); the numbers are in issue 14's `## Results`. The per-IP limit is back on.

## Earlier (2026-12-20): first event done, feedback sorted

On 2026-12-19 KRK FGC ran an event on test.krkfgc.pl: 3 rooms with their overlays, no issues, and the team praised the app. Their feedback, and where it goes:

1. `/` on test.krkfgc.pl redirects to `/rooms`: decided (option A) and written into issue 15.
2. Plus and minus buttons for the scores, for touch devices: not written up yet.
3. A tutorial page with screenshots and short WebM clips, instead of the PDF: not written up yet.
4. Live preview in customization (text boxes, marquee, break): already in `docs/deferred.md` (0008).
5. Drag-and-drop HUD layout editor over the game's screenshot: already in `docs/deferred.md` (0033).

Order confirmed by the user 2026-12-20: **17 → 18 → 15**, then the tutorial, then 4 and 5 as the first issues after v1.

- Issue 17: items 1 and 2.
- Issue 18 (added 2026-12-20): invite and reset links, so members set their own password; no email. The user's final manual check is inviting a new member (Lucid) with it.
- Issue 15 changed: the production database is no longer emptied at the cutover, because members were bulk-added in `/admin` for the event.

Also added to issue 15: the short links on `krkfgc.pl` (Linktree, Zrzutka, and every other redirect the friend's server serves today). **The user asks their friend for the full list of paths and targets.**

## Earlier (2026-12-19, night): issue 14 built, PR #24 open

Issue 14 (load test) is built on `issue-14-load-test`, PR #24 (https://github.com/piotrtabor/krkfgc-app/pull/24). CI is green, and the code review's fixes are on the branch. Decisions are in issue 14's `## Decisions`. The ones a later issue builds on:

- `OVERLAY_FEEDS_PER_IP` in the VPS `.env` replaces the 20 overlay feeds per IP (0016); production compose passes it through, and Payload's `onInit` warns while it is set. Only for a load test's run.
- `pnpm load:test` (`ops/load/`): 10 rooms (`load-01` … `load-10`) × 29 overlay feeds + 1 dashboard in headless Chromium, every room saving every 15 s for 15 minutes; it reports click-to-feed latency, drops and missed deliveries, and exits 1 on any. `LOAD_BASE_URL` and `LOAD_MINUTES` change the target and duration.
- The guide is `docs/ops/load-test.md`. On the local production stack, a clean 2-minute run gave click-to-feed p50 105 ms, p95 149 ms; a run with the app restarted midway was caught (drops, missed deliveries, exit 1).

None of the acceptance checks is ticked: they need the run against test.krkfgc.pl. **Next, for the user:** review and merge PR #24, deploy with **Run workflow**, then follow `docs/ops/load-test.md` (a member account in the local `.env`, the setting on, `docker stats` in a second window, `pnpm load:test`, the setting off). Bring back the script's result and the highest CPU and memory of the app and Postgres; Claude records them in issue 14, ticks the checks and sets it to `done` in a small docs PR. After that: issue 15 (launch), with `/slice 15`.

## Earlier (2026-12-18, night): issue 13 done, PR #22 merged, backups running on test.krkfgc.pl

Issue 13 (operations) is built on `issue-13-operations`, PR #22 (https://github.com/piotrtabor/krkfgc-app/pull/22). CI is green, and the code review's fixes are on the branch. Decisions are in issue 13's `## Decisions`. The ones a later issue builds on:

- `/api/health` (`src/app/api/health/route.ts`, outside the `(payload)` group so it is linted) runs `select 1` on the adapter's pool with a 3 s timeout: 200 `{ ok: true }` or 503 `{ ok: false }`.
- The weekly backup is `ops/prod/backup.sh`, run by the `deploy` user's crontab (Thursday 02:00 UTC), which every deploy installs. restic runs as the `restic/restic:0.20.0` image through `ops/prod/restic.sh`, and keeps 8 weekly snapshots on the Storage Box. The result pings healthchecks.io with its exit status.
- Setup, checking and restore are in `docs/ops/backups.md`, including a restore log for X2.
- Locally, backup, failure ping, restore and the health check were exercised in a "fake VPS": a `docker:cli` container with the Docker socket, its work folder at the same path in Docker Desktop's VM (`/opt/fakevps`; `/tmp` there is `noexec`), an `atmoz/sftp` container as the Storage Box, and `mendhak/http-https-echo` as healthchecks.io. Ubuntu in WSL has no Docker access on this machine.

PR #22 was merged and deployed 2026-12-18 (deploy with **Run workflow**: re-running an old Deploy run redeploys its old commit). The user did the one-time setup and all three checks on test.krkfgc.pl; the issue is `done`. The X2 restore found one bug the root-only local rehearsal missed: restic's restore folder is root-only, so the guide now reads the dump through a container (PR for the ticks). At the cutover (15), the Storage Box repository keeps test.krkfgc.pl's snapshots; they age out after 8 weeks.

PR #23 (ticks, guide fix, two e2e test fixes) was merged 2026-12-18. Then issue 14, above.

## Earlier (2026-12-18, late night): issue 12 built, PR #21 merged

Issue 12 (visual parity and DINish) is built on `issue-12-visual-parity-and-font`, PR #21 (https://github.com/piotrtabor/krkfgc-app/pull/21). CI is green, and the code review's fixes are on the branch. The production image builds locally with the font in it (CI's `image` job is skipped on PRs). All three acceptance checks are ticked: the user approved the side-by-side images by eye, an overlay in OBS, and members' pages in DINish. The issue is `done`. Decisions are in issue 12's `## Decisions` and ADR 0044's correction. The ones a later issue builds on:

- The font settings live in `src/overlays/font.ts` (stretch 119%, weight 520/750, word spacing 0.08 em) and `src/fonts/dinish.ts` (`next/font/local`, Bahnschrift's line box through `ascent-override`). After changing either, run `pnpm fonts:measure`: it rewrites `src/overlays/dinishWidths.ts`, which sizes long names and titles. `names.e2e` fails on a stale table.
- Tips are at most 350 characters (what the tips box holds).
- `seed/assets/` on this machine now holds the old app's logos and marquee images (gitignored; usable at the cutover, 15). The dev database's logos and themes use them; Payload stored kusoge as `kusoge-1.png`.
- The comparison scripts (old app on ports 3002 and 1999) are in this session's scratchpad, not the repo; the old app was started with `npx partykit dev` and `npx next dev -p 3002` in `../overlay`.

PR #21 was merged 2026-12-18. Then issue 13, above.

## Earlier (2026-12-18, late night): issue 06 built, PR #20 merged

Issue 06 (desktop preview) is built on `issue-06-desktop-preview`, PR #20 (https://github.com/piotrtabor/krkfgc-app/pull/20). CI is green, the code review's fixes are on the branch, every acceptance check is verified by e2e, and the issue is `done`. The user checked the look on the dev server. Decisions are in issue 06's `## Decisions`. The ones a later issue builds on:

- `<ScoreboardOverlay fields>` takes the dashboard's inputs in the texts' places, at the texts' fitted size; with no slots it renders as before. Issue 12's font change reaches the preview through it.
- The dashboard reads the room at depth 2 (overlays stay at depth 1): `dashboard.games` is `OfferedGame[]`, with each game's `hudLayout` and screenshot URL.
- Desktop and phone are switched by CSS only; both layouts render. E2E specs that type into the plain form set `test.use({ viewport: PHONE })`, and `draftMark` finds only the DRAFT! shown (`tests/e2e/member.ts`).
- Accepted gap: a screenshot's file replaced in `/admin` reaches open dashboards only on the next save or reload.
- The dev database's 7 games carry the old app's screenshots (attached by hand, dev only).
- The e2e experiment has a tentative verdict (`docs/e2e-log.md`): full runs at the end of a slice, only the spec being written before. Confirm or overturn it after one more slice.

This branch includes PR #19's docs commit, so the two merge in either order.

PR #20 was merged 2026-12-18. Then issue 12, above.

## Earlier (2026-12-18, night): issue 11 done, PR #18 merged

Issue 11 (themes) is built on `issue-11-themes`, PR #18 (https://github.com/piotrtabor/krkfgc-app/pull/18). CI is green, and the code review's fixes are on the branch. All four acceptance checks are ticked: the user checked check 1 (load krashout, the overlays change; edit krashout in `/admin`, they don't) by eye. PR #18 was merged 2026-12-18 after the user's review, and the issue is `done`. Decisions are in issue 11's `## Decisions`. The ones a later issue builds on:

- Load fills the customize page's draft (`loadTheme` is a read); Save writes it. Save as theme copies the room's **last save** and is disabled while DRAFT! shows; an existing name needs `overwrite`, else `name-taken`.
- A room's `themeName` means "based on": set by create, by Save after a Load, and by Save as theme. `saveCustomization`'s input now carries it.
- Seeded themes are recognized by name (`isSeededTheme`, `src/themes/seeded.ts`): delete and rename refused, values editable. `DEFAULT_THEME_NAME` is typed as a seeded theme.
- `/admin` checks a whole theme with `ThemeValues` (a Themes-only `beforeChange`), and a name with `ThemeName` (trimmed, 1–64 characters). `themeValuesFromDoc` converts a theme or a room's copy for both.
- This dev database's bijatyki has no marquee images, but CI's seed has them: an e2e step that relied on that failed in CI and was dropped.

**Next:** issue 06 (desktop preview), with `/slice 06`.

## Earlier (2026-12-18, evening): issue 04 done, PR #17 merged

Issue 04 (rooms page) is built on `issue-04-rooms-page`, PR #17 (https://github.com/piotrtabor/krkfgc-app/pull/17). CI is green, the code review's fixes are on the branch, and every acceptance check is ticked. Decisions are in issue 04's `## Decisions`. The ones a later issue builds on:

- `Actor` carries `isAdmin` (`toActor` in `src/access/actor.ts`), read with the session on every request.
- `renameRoom` and `deleteRoom` are in `src/rooms/commands.ts`; `RoomRef` (`{ slug: RoomSlug }`) is the input for a command that acts on an existing room. A deleted room's slug is free again, and its open overlays wait for a new room with it (0048).
- Rooms are readable by admins only through Payload (`/admin`, REST); our pages read with the Local API.
- Room details (creator, theme, OBS size, three copyable URLs, Rename, Delete) live in an expandable row (`RoomRow.tsx`). The rooms page's form messages are shared in `src/app/(members)/rooms/messages.ts`.
- `Button` has a `destructiveSolid` variant for the last step of something that can't be undone.

All four acceptance checks are ticked: the user checked OBS and the hidden Delete (signed in as the e2e member) by hand, and the issue is `done`.

PR #17 was merged 2026-12-18 after the user's review.

**Next:** issue 11 (themes), with `/slice 11`.

## Earlier (2026-12-18): issue 10 built, PR #16 merged

Issue 10 (customization) is built on `issue-10-customization-page`, PR #16 (https://github.com/piotrtabor/krkfgc-app/pull/16). CI is green, the code review's fixes are on the branch, and every acceptance check is ticked (check 3, box images on the scoreboard overlay, by the user's eye). Decisions are in issue 10's `## Decisions`. The ones a later issue builds on:

- **Saves to one room are queued** with `withRoomLock(slug, …)` (`src/rooms/lock.ts`). Payload writes the whole document on every update (`getFallbackValue`), so racing saves undid each other; ADR 0035 is corrected. Every new room command that writes reads and writes inside the lock, then notifies after it.
- `ThemeValues` (`src/themes/values.ts`) is a theme's look: colors, texts, tips, `mainLogo`, `marquee` (at least one), `boxes` (built-in or three images). Issue 11's theme editor saves the same shape; `imageFields` and the color and text fields are shared by Themes and Rooms.
- `roomSettings.resolution` ('720' … '2160', default '1080') feeds the OBS hint that issue 04 shows.
- Event mode (no removals during an event) is deferred (`docs/deferred.md`).
- test.krkfgc.pl themes and rooms have no images until the reseed at the cutover (15).

**Next:** the user reviews and merges PR #16. Then issue 04.

## Earlier (2026-12-17, evening): PR #15 reviewed, waiting for the merge

The file-by-file review of PR #15 is done (8 steps, logic and tests first). CI is green, the e2e tests pass locally (logged), and the user checked the logo dropdown and overlay in the browser. Changes from the review, all test first:

- Uploads: an SVG sized in percent (`width="100%"`, no `viewBox`) counts as unsized, as in Payload's own probe. A test pins Payload's refusal of an SVG with a script (since 3.90), under our `sandbox` header.
- **Offering isn't using:** only a field that shows an item blocks its delete (scoreboard game and logo, a game's screenshot). An offered-only item is deleted, the database removes it from the offer lists, and those dashboards get a fresh snapshot. `findUsages(…, { req, blockingOnly })`; `USAGES` entries say `blocksDelete`; one `libraryHooks(collection)`.
- A failed live update in a library hook is logged, not thrown, so it never rolls back the member's edit.
- New rooms start on the **oldest** logo, as for games (was: first by name).
- The seed's output marks gray stand-ins, so a missing file in `seed/assets/` shows in the logs at the cutover (15).
- Two flaky tests fixed: a random logo name could become the default; `library.int.spec.ts` didn't seed first, so its games could be the oldest. `--sequence.shuffle.files` reproduces order bugs.
- The `req.context` trap in Payload hooks is a rule in AGENTS.md.
- Issue 10 got a line: removing the shown logo from the offered logos switches the room to "No logo"; the shown game needs a rule too.
- The logo dropdown: 36px thumbnails, centered labels, "No logo" aligned. `seed-data.local.json` on this machine got the `logos` list.

**Next:** the user merges PR #15. Then issue 10 (customization).

## Earlier (2026-12-17): issue 09 built, PR #15 open

Issue 09 (library in `/admin`) is built on `issue-09-library-in-admin`, PR #15 (https://github.com/piotrtabor/krkfgc-app/pull/15). All seven parts are built test first, every acceptance check is verified by tests, and the issue is `done`. The code review (standards and spec) is done; its fixes are on the branch. Decisions are in issue 09's `## Decisions`. The ones a later issue builds on:

- `findUsages(payload, collection, id, req?)` reads the `USAGES` map in `src/collections/library/usages.ts`; a test fails when a field pointing at a library collection is missing from it. Issue 10's theme image fields go in that map.
- Deleting an item in use is refused with a 409 that names its users, including a game's screenshot.
- Library edits reach overlays through an `afterChange` hook that reads the snapshot with the hook's `req`, inside the save's transaction (Payload hooks run before the commit). No delayed second notify: the user accepted the rare case of a failed commit.
- Rooms offer logos (`roomSettings.logos`) and show one (`liveScoreboard.logo`, null is "No logo"). A new game or logo reaches only rooms created after it; existing rooms get it through customization (10), as the user decided.
- `pnpm seed` uploads logos and screenshots from `seed/assets/` or gray stand-ins. `media/` and `seed/assets/` are in `.dockerignore`: the local production stack caught the image carrying root-owned uploads.
- An SVG with no size is refused with a clear message in all four collections.

This machine was set up during the session: `.env`, Playwright's Chromium and the GitHub CLI (`gh`, signed in) are installed. `pnpm db:up` is needed after Docker starts.

**Next:** the review of PR #15 (done, above).

## Earlier (2026-12-15, late): issue 08 built, PR #13 open

Issue 08 (feed resilience) is built on `issue-08-feed-resilience`, PR #13, CI green. All five acceptance checks are verified (the restart check by hand on the local production stack), and the issue is `done`. Decisions are in issue 08's `## Decisions`. The ones a later issue builds on:

- Feeds send a `ping` every 15 s. `watchFeed` (`src/realtime/watchdog.ts`) recreates the EventSource after a CLOSED error or 37.5 s of silence, waiting 5–7 s.
- Limits: 30 feeds per room, 20 overlay feeds per IP (dashboards count only toward the room). Over a limit: `busy` with `retry: 30000`; every normal feed starts with `retry: 3000`.
- Snapshot messages carry `build` (Next's `NEXT_DEPLOYMENT_ID`, `sha-<commit>` from CI); an overlay reloads once per new build. A message format change is now safe across deploys.
- The dashboard feed answers a signed-out request with `signed-out` (no longer a 401), and the dashboard opens the sign-in dialog; a save answering `unauthenticated` opens it too.
- Members' pages read the session from the current cookies (`src/access/session.ts`).
- E2E tests are for what only a browser shows; anything else goes in integration tests (e2e audit, 2026-12-15). Creating rooms through the dialog is most of the e2e time, and ADR 0028 rules out a faster path.
- After deploying 08, reload the overlays on the stream PCs once: the old code has no watchdog.

**Next:** after the user merges PR #13, issue 09 (library in /admin: games, logos, marquee and box images).

## Earlier (2026-12-15, night): issue 07 built, PR #11 merged

Issue 07 (break overlay and break tab) is built on `issue-07-break-overlay-and-tab`, PR #11, CI green. All four acceptance checks are verified (the tips cross-fade by the user, on the dev server), and the issue is `done`. Ten decisions are in issue 07's `## Decisions`. The ones a later issue builds on:

- Feed messages are `{ snapshot, serverTime }`; `useRoomFeed` returns `serverOffset` and shares unchanged objects (`replaceEqualDeep`). An overlay open across a deploy can't read the new shape until it reloads: issue 08's self-recovery should cover a format change.
- The dashboard snapshot holds each tab as `{ saved, lastSave }`; `useDashboard` opens one feed and keeps a draft per tab (`src/dashboard/useDashboard.ts`).
- Issue 09 fills the snapshot's `break.mainLogo` (null: the bundled logo) and `break.marquee` (empty, over a black base).
- Themes and room copies hold the break gradient (in `colors`), `overlayTexts` and `tips`; issue 10 edits them. Existing themes on test.krkfgc.pl have no tips until the cutover reseed (issue 15).
- The dev database got the `break_tab` SQL applied by hand (rooms kept); its themes have no tips either.

**Next:** after the user merges PR #11, issue 08 (overlays that recover on their own, sign-in dialog).

## Earlier (2026-12-14, evening): issue 05 built, PR open

Issue 05 (full scoreboard tab) is built on `issue-05-full-scoreboard-tab`, every acceptance check is verified by tests, and the PR is waiting for the user's review. Ten design choices are in issue 05's `## Decisions`. The ones a later issue builds on:

- The scoreboard logo moved to issue 09, which builds Logos.
- The draft is a pure reducer (`src/dashboard/draft.ts`) under `useRoomDraft`. DRAFT! shows only while the draft differs from the save. Feed messages reach it through the feed's `onSnapshot` handler (`useEffectEvent`), not an effect. The break tab (07) can follow the same shape.
- "Someone else saved" means another tab: saves return their `savedAt`, and the dashboard snapshot's `lastSave` is `{ by, at }`.
- The dashboard feed answers a signed-out request with a 401, and the page says live updates stopped. Issue 08's sign-in dialog re-opens it.
- The save limit (`save` bucket, 60/min per member) is checked inside the command, so 07's break save gets it too.
- Shared clock: `useNow()` (`useSyncExternalStore`), for any "time ago" or countdown text.
- The migration `scoreboard_tab` backfills existing rooms (all games, the 7 title presets); it was tried on a scratch database.

Small things noticed, not fixed: members' pages have no favicon (the browser's `/favicon.ico` request is a 404). `pnpm migrate:check` fails on Windows because `cmd.exe` has no `test`; its steps pass one by one, and CI (Linux) runs it as written.

**Next:** after the user merges PR for 05, issue 07 (break tab and overlay).

## Earlier (2026-12-14): issue 03 done, the app is live on https://test.krkfgc.pl

PR #5 merged; the first deploy ran through `deploy.yml` with the user's approval. Every acceptance check passed, including the user's: OBS on a station PC updated from a phone save, and the session cookie shows `Secure` and `HttpOnly`. Six design choices are in issue 03's `## Decisions`.

How it runs now:

- Deploy: Actions → Deploy → Run workflow (optional commit for a rollback) → approve in the `production` environment. Nothing is built on the VPS.
- The VPS holds `/home/deploy/krkfgc/.env` (`SITE_HOSTNAME`, generated `PAYLOAD_SECRET` and `POSTGRES_PASSWORD`, `FIRST_ADMIN_EMAIL`; the password line was removed after the first start) and `IMAGE_TAG`, written by each deploy.
- The library on test.krkfgc.pl is the placeholder seed: there is no `seed-data.local.json` yet. Tips and images aren't in the seed schema yet; notes in issues 07, 09 and 15 (empty the production database before the cutover so the full seed runs).
- Bots probe the hostname within a minute of the certificate (Certificate Transparency); a malformed server-action request in the logs is one of them.

Decided and dropped 2026-12-14: lowercasing capitals typed into the slug field. The user keeps the current rule (lowercase only, with the message).

**Build order (agreed 2026-12-14; the numbers are not the order):** 05 → 07 → 08 → 09 → 10 → 04 → 11 → 06 → 12 → 13 → 14 → 15.

- 05 first: seven issues wait on it (06–12, and 14 through 08), and it brings the dashboard up to the old app's level.
- 07 and 08 next: with them a station is usable at an event (break screen, overlays that recover on their own).
- 04 after 10: its break URL needs 07, its OBS hint (the room's resolution) and customization link need 10, and its "too short" badge needs 09 and 10. Built then, it has no placeholders.
- 13 near the end: test.krkfgc.pl holds only disposable data until the cutover empties it (issue 15).

Small UI changes merged 2026-12-14 (PR #7): copy buttons for the slug and the full scoreboard URL (`CopyButton`, `siteUrl()`), "+ New room" above the search, a Save icon.

Then issue 05 was built (above).

## Earlier (2026-12-13): issues 01, 02 and 16 merged

PR #1 (issue 01) and PR #2 (issue 02, members and sign-in) are merged into `main`. The file-by-file review of PR #2 is recorded in issue 02's `## Decisions` and ADR 0058. In short, the review changed these things:

- At least one admin always remains: one `afterOperation` hook, so bulk actions roll back as a whole. The race of two admins acting at the same moment is accepted; the recovery `psql` command is in the ADR (0058). Research: `docs/research/payload-users-and-roles.md`.
- The session cookie is always `Secure` and copies every flag from Payload's own. Phones test the dev server through a `cloudflared` HTTPS tunnel (AGENTS.md "Testing on a phone"; checked on Android Chrome).
- `/login` keeps the email after a failed sign-in. The user confirmed the `/login` message wording, and "Not saved: unauthenticated" on the dashboard until D8's sign-in dialog.
- Issue 03 got two checks: only Caddy's ports answer from outside, and the session cookie shows `Secure`.
- Discord login is low priority in `docs/deferred.md`. A Better Auth plugin was ruled out for now because of version risk.

**Issue 16 (members' pages look and feel)** is in PR #3 (https://github.com/piotrtabor/krkfgc-app/pull/3, CI green), branch `issue-16-members-pages-look`. Built short, as the user asked: shadcn's current defaults (`init -d`, `next-themes` following the system theme), one shared shell, separate root layouts for members' pages and overlays (0059). After the user's first look (2026-12-13): the rooms list is a table with icon actions (Dashboard primary, Preview overlay outline), New room is a "+" that opens a dialog, Sign out is an icon, and `/rooms?q=` searches by name or slug. Sorting, pagination and the theme switch are deferred. The user checked dark and light; light didn't show at first because the old app had left a `theme` key in `localhost:3000`'s localStorage.

PR #3 was merged 2026-12-13 after the user's check in the browser. Then issues were tidied: issue 04 trimmed to what 16 didn't build, and the Discord redirect (P6) moved from 13 to 15. Rough sizes of the remaining issues: 03 M, 04 S–M, 05 L, 06 M, 07 L, 08 M–L, 09 M, 10 L, 11 S–M, 12 M, 13 S–M, 14 M, 15 S.

## Earlier: step 7 notes (2026-12-07 to 2026-12-12)

- `docs/PRD.md` is drafted with requirement IDs (M, R, C, T, L, D, O, F, P) and release criteria (X1–X6). Its "Open questions" section records each answer.
- Decided in step 7: issues are Markdown files in `docs/issues/` (0041); test hostname first, then a DNS cutover of `krkfgc.pl` (0042); the VPS was rebuilt by a script (0043, done in a separate session); DINish is the font (0044, research in `docs/research/bahnschrift-fallback.md`).
- `initialPrompt.md` moved to `docs/brief.md` (0027).
- Test hostname decided 2026-12-10: `test.krkfgc.pl` (0045). We own `krkfgc.pl`; the user adds the `A` record before the first deploy.
- Issues 01–15 written 2026-12-10 in `docs/issues/`. Order (0049): 01 local tracer bullet with a dev member, 02 sign-in, 03 deploy to `test.krkfgc.pl`, then features, ops, load test (14) and launch (15). A script check confirmed every PRD ID appears in some issue's `Covers:` line.
- Issues approved by the user 2026-12-10. **Issue 01 built** on branch `issue-01-scoreboard-locally`: all acceptance checks pass locally (35 unit/integration tests, the Playwright test, restart survival). CI green on GitHub; 01 marked `done`. Not merged to `main` yet: waiting for the user.
- **Review of PR #1 finished 2026-12-12** (https://github.com/piotrtabor/krkfgc-app/pull/1): every file reviewed, CI green. **Next: the user decides on merging.**
- Changes made during the review, all on the PR branch and green in CI:
  - American spelling everywhere, enforced by cspell in `pnpm lint` (0051).
  - Roadmap comments trimmed; comments explain why (rule in AGENTS.md).
  - GraphQL, Lexical, sharp in the Payload config, and the template image pattern removed (0052).
  - Three command tests added (same-slug race, unknown theme, unsigned save).
  - Per-room broadcast queue fixes out-of-order snapshots (`tests/int/feed-order.int.spec.ts`).
  - Database pool timeouts (0053).
  - 2026-12-12: the overlay canvas is scaled by a `<head>` script before the first paint, not by a layout effect (720p OBS showed a cropped overlay until React loaded). `useRoomFeed` keeps its `useEffect`: switch to `useSyncExternalStore` only if two components read one feed.
  - 2026-12-12: long player names shrink to fit the visible 340px of the box, down to 16px, then end in an ellipsis; sized from an Arial width table (`src/overlays/fitText.ts`) that issue 12 replaces with DINish's.
  - 2026-12-12: the test database is reset at the start of every run (0054); a test proves `saveScoreboard` keeps the room's game; CI actions updated to their Node 24 releases; research into transition animations deferred.
  - 2026-12-12: the rooms list sorts newest first; `vitest.setup.ts` throws without `TEST_DATABASE_URL`. Deferred: rooms list pagination, search, sorting, and an "unused for 3 months" label. Issue 05 got a check for the cleared-score `NaN` warnings.
- After the review: the user decides on merging PR #1. Never merge without their explicit go-ahead. **Then:** issue 02 (members and sign-in).
- M7 (redirect to `/login` and back) and D11 (dropdowns follow remote updates) and O10 (an overlay for a not-yet-created room waits silently, then starts working) confirmed 2026-12-10 (0046, 0047, 0048).

## Earlier notes (after step 6)

- The prototype verdict is recorded in ADR 0015. The prototype code lives only on branch `prototype/obs-sse`, not on `main`.
- **Next:** step 7, write `docs/PRD.md`, then vertical-slice issues. The first slice puts one room's scoreboard overlay on stream end to end (with one Playwright test, ADR 0039).
- Renames made in step 6: the match display is the **scoreboard** (ADR 0037); a room's data connection is a **feed**, and "stream" means only the broadcast (ADR 0040).
- **For step 7:** the user wants a simple **load test** before the first event, as its own issue. Target the limits in ADR 0016: about 10 rooms × 30 overlay SSE connections (about 300 feeds), plus steady dashboard saves, run against the real VPS. Check memory/CPU and that update latency stays low.

## Working agreements learned in the session

- The user answers grilling rounds with short replies per question number. In a reply, "agree" means accepting the recommendation.
- An ADR when a future reader would likely undo or re-argue the decision without knowing why. Surprise, a real trade-off and cost to reverse outside the code are signals, not gates: one strong signal or two weaker ones are enough. Other decisions go in the issue's `## Decisions` section. Agreed 2026-12-12 (rule and index: `docs/adr/README.md`), replacing first "every decision is an ADR", then a brief "all three must hold".
- Strict wording in an ADR ("every request") may state intent, not a hard rule: propose the simpler design that meets the intent.
- The dev database may be changed freely; tell the user before anything touches production data.
- The user is learning development through this project: when reviewing a design choice, explain the concepts (with small code sketches) before asking for confirmation, and take design choices one at a time.
- The user owns product decisions. For technical choices, recommend one option and let the user confirm.
- PR review style that works: one file (or small group) at a time; the user asks questions, Claude explains with a small sketch, recommends one change, and asks before doing it. Each agreed change is made test first where possible (show it red, then green), then pushed with CI checked.
- Watch context usage. Before it gets tight, update this file so a fresh session can continue.
