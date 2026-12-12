# Planning progress

The plan follows the process in `docs/brief.md`. Read this file first when you pick up the work in a new session.

| Step | Status | Output |
| --- | --- | --- |
| 1. Read `../overlay` | Done; user confirmed 2026-12-04 | `docs/current-overlay.md` |
| 2. Grilling (with docs) | Done; frontier empty, user confirmed shared understanding | ADRs 0001–0034, `docs/deferred.md` |
| 3. Research | Done for all decisions so far | `docs/research/*.md` |
| 4. Domain modeling | Done: every decision has an ADR naming its rejected options; ADR terms are in the glossary | `GLOSSARY.md`, `docs/adr/` |
| 5. Prototype | Done 2026-12-07: verdict **yes** (T1–T10 passed in OBS 33.0.3 over LAN; T10 turned into an unplanned server-sleep test, also recovered) | branch `prototype/obs-sse`; result in ADR 0015 |
| 6. Codebase design | Done 2026-12-07: every v1 feature maps to a module; four design choices reviewed one by one (ADRs 0035–0040) | `docs/module-map.md` |
| 7. PRD + issues | Done 2026-12-10: 15 issues approved (16 added 2026-12-12). Building: 01 merged; 02 in review (PR #2) | `docs/PRD.md`, `docs/issues/` (0041, 0049) |

## Where we stopped (2026-12-12): PR #2 (issue 02) open for review

PR #1 (issue 01) is merged. **Issue 02 (members and sign-in)** is done on branch `issue-02-members-and-sign-in`: https://github.com/piotrtabor/krkfgc-app/pull/2, CI green. Locally: 109 unit/integration tests and 11 Playwright tests pass, the latter against the dev database (which now holds the user's admin and the seeded e2e member). The user checked `/admin` by hand as a member and as an admin.

Decided with the user: saves extend the session, page loads only check it (0055); one `role` select, first account always admin (0056); login limits as Payload's lockout plus a per-IP limit on failed logins in auth hooks, proven by a POC (0057). Smaller decisions are in issue 02's `## Decisions` (the "locked" message, the first-admin rule for seeded accounts, sign out on `/rooms`). `requireMember` was renamed `currentMember`. `/` stays a 404 until issue 15 adds the Discord redirect.

Issue 16 (members' pages look and feel) was added at the user's request: shadcn with minimal Tailwind, footer branding, dark by default with a system-theme first visit, the Bijatyki logo, DINish once issue 12 brings it. Build it after 02 or 03 and before 04.

Choices made while the user was away, not yet discussed (raise them in the review):
- `/login` messages: "Wrong email or password." / locked for 10 minutes, "Wait, or ask an admin to unlock it." / "Too many failed logins from this network. Try again in 15 minutes."
- `/login` skips the form when already signed in and goes straight to `next`.
- Members can read and edit only their own account (for their password in `/admin`); only admins delete accounts or unlock them.
- In `/admin`, accounts are titled by display name (max 40 characters).
- The dashboard still shows "Not saved: unauthenticated" after a session ends; the sign-in dialog is D8, a later issue.
- Integration tests call Payload's REST handlers in-process (`tests/int/helpers.ts` `rest()`), so `/api` access rules are tested without a server.
- `@payloadcms/next/auth`'s `login` isn't used: it doesn't pass request headers to Payload, so the per-IP limit would see no IP. Details in `docs/research/payload-v3.md` section 8.

**Review of PR #2 in progress.** Order: (1) `Users.ts` + `roles.ts`, (2) `src/limits/*`, (3) `src/access/*`, (4) `/login` UI and rooms and dashboard changes, (5) seed and tests, (6) docs. Group 1 done 2026-12-12: the user confirmed the two choices about members' own accounts and display-name titles (the first two bullets above). Research in `docs/research/payload-users-and-roles.md` found that we match Payload's usual pattern, but Payload has no built-in guard for the last admin, so we added the "at least one admin remains" guard (0058, commit c29edbf, CI green).

Groups 2 and 3 done: issue 03 got checks that only Caddy is reachable and that the session cookie is `Secure`; the cookie is now always `Secure` and copies every flag from Payload's own (CI green). Discord login is marked low priority in `docs/deferred.md` (Better Auth plugin: version risk).

**Next:** group 4 (`/login` UI, rooms and dashboard changes). Never merge without the user's go-ahead. Then issue 03 or 16.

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
