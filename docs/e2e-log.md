# E2E experiment log

Started 2026-12-16. Question: would sessions run more smoothly if local e2e runs waited until the end of a slice? The risk is a bug that an early run would catch but a run at the end would not, or would catch only after more work was built on top of it.

## How to log

Add one row for every local `pnpm test:e2e` run, including reruns. Take the time from Playwright's summary line, e.g. `12 passed (1.4m)`.

A finding is **substantial** when a failure shows a real bug in the app that the unit and integration tests missed. These don't count: a flaky test, a test that is wrong, a setup problem (dev server not running, database not seeded, login rate limit). Log them anyway and say which kind they were.

## Local runs

| Date       | Slice | Step (tdd / verify / review fix) | Time  | Result              | Substantial? What it caught                                                                                                                                                                                                   |
| ---------- | ----- | -------------------------------- | ----- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-17 | 09    | tdd (part 6, logo e2e)           | —     | 1 failed (setup)    | No: setup problem. Playwright's Chromium wasn't installed in this folder (`pnpm exec playwright install chromium`)                                                                                                            |
| 2026-12-17 | 09    | tdd (part 6, logo e2e)           | 2.0m  | 27 passed           | No: first run of the logo checks, after parts 4–7 were built and green in int tests                                                                                                                                           |
| 2026-12-17 | 09    | verify (local production stack)  | 45.6s | 27 passed           | No. The stack itself first failed to start: the image carried local `media/` uploads, root-owned, so the app couldn't write to the volume. Found by starting the stack, before e2e ran; fixed in `.dockerignore`              |
| 2026-12-17 | 09    | review fix (after the PR review) | 3.4m  | 26 passed, 1 failed | No: most likely flaky. `toHaveURL` timed out after creating a room in a break test, on the first run after starting the dev server (pages compile on first visit). The break spec passed 4/4 alone right after                |
| 2026-12-17 | 09    | review fix (rerun)               | 27.1s | 4 passed            | No: `break.e2e.spec.ts` alone                                                                                                                                                                                                 |
| 2026-12-17 | 09    | review fix (rerun, warm server)  | 2.7m  | 27 passed           | No: covers the review changes (oldest logo as the default, offered-only deletes)                                                                                                                                              |
| 2026-12-17 | 09    | review fix (logo dropdown look)  | 44.2s | 7 passed            | No: `dashboard` and `scoreboard` specs, after the 36px thumbnails and the aligned "No logo"                                                                                                                                   |
| 2026-12-18 | 04    | tdd (rooms page UI)              | 2.1m  | 6 passed, 1 failed  | No: the test was wrong. `name: 'Details'` also matched "Copy slug e2e-details-…" (Playwright matches names as substrings); fixed with `exact: true`                                                                           |
| 2026-12-18 | 04    | tdd (rerun)                      | 27.0s | 7 passed            | No: `rooms.e2e.spec.ts` alone. First run of the details panel, rename and delete checks                                                                                                                                       |
| 2026-12-18 | 04    | verify                           | 2.0m  | 33 passed           | No: the full suite after the slice was built                                                                                                                                                                                  |
| 2026-12-18 | 04    | review fix                       | 28.1s | 7 passed            | No: `rooms.e2e.spec.ts` alone, after the review fixes (shared messages, solid red variant, the delete dialog closing itself)                                                                                                  |
| 2026-12-18 | 11    | tdd (theme controls, red)        | 11.9s | 1 passed, 1 failed  | No: the planned red. The Save as theme button didn't exist yet                                                                                                                                                                |
| 2026-12-18 | 11    | tdd (theme controls)             | 6.2s  | 1 passed, 1 failed  | No: the test was wrong. The spec's `save` helper's `name: 'Save'` also matched "Save as theme…"; fixed with `exact: true`                                                                                                     |
| 2026-12-18 | 11    | tdd (rerun)                      | 10.3s | 2 passed            | No: first green run of Load and Save as theme                                                                                                                                                                                 |
| 2026-12-18 | 11    | verify                           | 1.8m  | 34 passed           | No: the full suite after the slice was built                                                                                                                                                                                  |
| 2026-12-18 | 11    | review fix (red)                 | 12.7s | 1 passed, 1 failed  | No: the planned red. The dialog said "fix the fields marked below" for a room with no marquee image; found by the review, not by e2e                                                                                          |
| 2026-12-18 | 11    | review fix                       | 29.6s | 2 passed            | No: "Overwrite" after another tab took the name, and the incomplete-room message                                                                                                                                              |
| 2026-12-18 | 11    | review fix (full suite)          | 2.2m  | 34 passed           | No: the full suite after the review fixes                                                                                                                                                                                     |
| 2026-12-18 | 11    | CI fix                           | 40.5s | 5 passed            | No: the test was wrong. CI failed 3/3 because it assumed a new room has no marquee image, true only on this dev database (bijatyki predates marquee images); CI seeds one. The step is dropped; the int test pins the message |

## Baseline: CI (backfilled 2026-12-16)

CI runs e2e on every push (`.github/workflows/ci.yml`). The last 40 runs (2026-12-14 to 2026-12-15, issues 05, 07 and 08 and small chores) took 3362 s in all (about 56 min, 38–120 s per run). One run failed, on `c9de70a` (issue 08): two timer tests in `tests/e2e/break.e2e.spec.ts` failed all three retries. Only comment changes came after it, so it was most likely flaky. No substantial findings.

Local runs from earlier sessions weren't recorded.

## Verdict

Tentative, 2026-12-18 (after 09, 04 and 11; issue 10 logged no local runs): run e2e at the end of a slice (verify, review fixes), plus only the spec being written while a slice is built. The 19 local runs so far took about 21 minutes and found nothing substantial: their failures were planned reds, wrong tests, setup and one flake. The one real problem (uploads in the image, 09) came from starting the local production stack, not from e2e. The sample is small, so logging continues through issue 06; confirm or overturn then.
