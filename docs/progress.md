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
| 7. PRD + issues | Done 2026-12-10: 15 issues approved. Building: 01 merged; 02 built, awaiting answers | `docs/PRD.md`, `docs/issues/` (0041, 0049) |

## Where we stopped (2026-12-12): issue 02 built, waiting on the user's answers

PR #1 (issue 01) is merged. **Issue 02 (members and sign-in)** is built on branch `issue-02-members-and-sign-in`, pushed, PR not opened yet. Locally: lint, typecheck, 106 unit/integration tests and 10 Playwright tests pass. Playwright ran against a throwaway database (`krkfgc_e2e_scratch`, dropped afterwards), not the dev database.

Decided with the user before building: saves extend the session, page loads only check it (0055); one `role` select, first account always admin (0056); login limits as Payload's lockout plus a per-IP limit on failed logins in auth hooks, proven by a POC (0057). New working rule: challenge ADR wording that is stricter than its intent.

### Questions for the user (answer by number)
Answered 2026-12-12: 1 (the dev database had no accounts; schema pushed, the user made their admin on the create-first-user screen and it got `role: admin`), 2 (E2E variables in `.env`, e2e member seeded; Playwright passes against the dev database), 3 (keep the first-admin rule as is), 4 (keep the "locked" message; recorded in issue 02's `## Decisions`).

5. **Sign out.** Answered: added on `/rooms` (see issue 02's Decisions).
6. **Manual check in `/admin`.** Done 2026-12-12: both the e2e member and the admin matched every expected result. `/` stays a 404 until issue 15 adds the Discord redirect.
7. **Name.** Answered: `requireMember` renamed to `currentMember` (it returns null; `memberOrLogin` is the one that redirects).
- Added 2026-12-12 at the user's request: **issue 16, members' pages look and feel** (shadcn, minimal Tailwind, footer branding; PRD U1–U4), to build after 02 or 03 and before 04. It has three open questions (light or dark, header logo, font).

8. **Issue status:** every acceptance check is covered by a test. Mark 02 `done` in this PR once you're happy? It's still `todo`.

### Choices I made while the user was away (overrule any)
- `/login` messages: "Wrong email or password." / locked for 10 minutes, "Wait, or ask an admin to unlock it." / "Too many failed logins from this network. Try again in 15 minutes."
- `/login` skips the form when already signed in and goes straight to `next`.
- Members can read and edit only their own account (for their password in `/admin`); only admins delete accounts or unlock them.
- In `/admin`, accounts are titled by display name (max 40 characters).
- The dashboard still shows "Not saved: unauthenticated" after a session ends; the sign-in dialog is D8, a later issue.
- Integration tests call Payload's REST handlers in-process (`tests/int/helpers.ts` `rest()`), so `/api` access rules are tested without a server.
- `@payloadcms/next/auth`'s `login` isn't used: it doesn't pass request headers to Payload, so the per-IP limit would see no IP. Details in `docs/research/payload-v3.md` section 8.

**Next:** the user answers the questions; then open the PR and review it file by file (`review-file-by-file`). Never merge without their go-ahead. Then issue 03.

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
- ADRs only for decisions that pass the three-gate test (hard to reverse, surprising, real trade-off); smaller decisions go in the issue's `## Decisions` section. Agreed 2026-12-12, replacing "every decision is an ADR" (index: `docs/adr/README.md`).
- Strict wording in an ADR ("every request") may state intent, not a hard rule: propose the simpler design that meets the intent.
- The dev database may be changed freely; tell the user before anything touches production data.
- The user is learning development through this project: when reviewing a design choice, explain the concepts (with small code sketches) before asking for confirmation, and take design choices one at a time.
- The user owns product decisions. For technical choices, recommend one option and let the user confirm.
- PR review style that works: one file (or small group) at a time; the user asks questions, Claude explains with a small sketch, recommends one change, and asks before doing it. Each agreed change is made test first where possible (show it red, then green), then pushed with CI checked.
- Watch context usage. Before it gets tight, update this file so a fresh session can continue.
