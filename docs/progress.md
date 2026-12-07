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
| 7. PRD + issues | In progress: PRD drafted, open questions 1–4 answered; issues not started | `docs/PRD.md`, `docs/issues/` (0041) |

## Where we stopped (2026-12-07, during step 7)
- `docs/PRD.md` is drafted with requirement IDs (M, R, C, T, L, D, O, F, P) and release criteria (X1–X6). Its "Open questions" section records each answer.
- Decided in step 7: issues are Markdown files in `docs/issues/` (0041); test hostname first, then a DNS cutover of `krkfgc.pl` (0042); the VPS was rebuilt by a script (0043, done in a separate session); DINish is the font (0044, research in `docs/research/bahnschrift-fallback.md`).
- `initialPrompt.md` moved to `docs/brief.md` (0027).
- **Paused on open question 6: which test hostname.** Options put to the user: A `test.krkfgc.pl` (one `A` record on the friend's DNS; recommended), B a domain the user already owns, C `<vps-ip>.sslip.io`. Ask it again when resuming.
- **Then:** ask any remaining PRD questions one at a time, and write the vertical-slice issues in `docs/issues/` (format in 0041). The first slice puts one room's scoreboard overlay on stream end to end, with one Playwright test (0039). Include the load test (X3) as its own issue. Every requirement ID in the PRD must be covered by at least one issue.
- Three small requirements were added to the PRD without an ADR and haven't been challenged yet: M7 (redirect to `/login` and back), D11 (dropdowns follow remote updates), O10 (an overlay for a not-yet-created room starts working once it exists).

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
- Watch context usage. Before it gets tight, update this file so a fresh session can continue.
