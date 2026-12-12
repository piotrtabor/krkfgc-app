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
| 7. PRD + issues | Drafted 2026-12-10: PRD open questions answered; 15 issues written, every PRD ID covered; awaiting the user's review | `docs/PRD.md`, `docs/issues/` (0041, 0049) |

## Where we stopped (2026-12-07, during step 7)
- `docs/PRD.md` is drafted with requirement IDs (M, R, C, T, L, D, O, F, P) and release criteria (X1–X6). Its "Open questions" section records each answer.
- Decided in step 7: issues are Markdown files in `docs/issues/` (0041); test hostname first, then a DNS cutover of `krkfgc.pl` (0042); the VPS was rebuilt by a script (0043, done in a separate session); DINish is the font (0044, research in `docs/research/bahnschrift-fallback.md`).
- `initialPrompt.md` moved to `docs/brief.md` (0027).
- Test hostname decided 2026-12-10: `test.krkfgc.pl` (0045). We own `krkfgc.pl`; the user adds the `A` record before the first deploy.
- Issues 01–15 written 2026-12-10 in `docs/issues/`. Order (0049): 01 local tracer bullet with a dev member, 02 sign-in, 03 deploy to `test.krkfgc.pl`, then features, ops, load test (14) and launch (15). A script check confirmed every PRD ID appears in some issue's `Covers:` line.
- Issues approved by the user 2026-12-10. **Issue 01 built** on branch `issue-01-scoreboard-locally`: all acceptance checks pass locally (35 unit/integration tests, the Playwright test, restart survival). CI green on GitHub; 01 marked `done`. Not merged to `main` yet: waiting for the user.
- **Now (2026-12-12): the user is reviewing PR #1** (https://github.com/piotrtabor/krkfgc-app/pull/1) file by file, to learn. The suggested reading order is the PR's first comment. Groups 1–4 and the browser group (`realtime/client.ts`, `overlays/`, the pages) are done, and in the tests group `tests/int/helpers.ts` and `vitest.setup.ts` are done. **Resume at `tests/int/rooms.int.spec.ts`**, then `feed-order.int.spec.ts`, `database.int.spec.ts`, the e2e tests and `.github/workflows/ci.yml`.
- Changes made during the review, all on the PR branch and green in CI:
  - American spelling everywhere, enforced by cspell in `pnpm lint` (0051).
  - Roadmap comments trimmed; comments explain why (rule in AGENTS.md).
  - GraphQL, Lexical, sharp in the Payload config, and the template image pattern removed (0052).
  - Three command tests added (same-slug race, unknown theme, unsigned save).
  - Per-room broadcast queue fixes out-of-order snapshots (`tests/int/feed-order.int.spec.ts`).
  - Database pool timeouts (0053).
  - 2026-12-12: the overlay canvas is scaled by a `<head>` script before the first paint, not by a layout effect (720p OBS showed a cropped overlay until React loaded). `useRoomFeed` keeps its `useEffect`: switch to `useSyncExternalStore` only if two components read one feed.
  - 2026-12-12: long player names shrink to fit the visible 340px of the box, down to 16px, then end in an ellipsis; sized from an Arial width table (`src/overlays/fitText.ts`) that issue 12 replaces with DINish's.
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
- Record **every** decision as an ADR, as `docs/brief.md` asks, not only the decisions that pass the domain-modeling skill's three-gate test.
- The user is learning development through this project: when reviewing a design choice, explain the concepts (with small code sketches) before asking for confirmation, and take design choices one at a time.
- The user owns product decisions. For technical choices, recommend one option and let the user confirm.
- PR review style that works: one file (or small group) at a time; the user asks questions, Claude explains with a small sketch, recommends one change, and asks before doing it. Each agreed change is made test first where possible (show it red, then green), then pushed with CI checked.
- Watch context usage. Before it gets tight, update this file so a fresh session can continue.
