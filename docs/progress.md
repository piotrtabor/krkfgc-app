# Planning progress

The plan follows the process in `initialPrompt.md`. Read this file first when you pick up the work in a new session.

| Step | Status | Output |
| --- | --- | --- |
| 1. Read `../overlay` | Done; user confirmed 2026-12-04 | `docs/current-overlay.md` |
| 2. Grilling (with docs) | Done; frontier empty, user confirmed shared understanding | ADRs 0001–0031, `docs/deferred.md` |
| 3. Research | Done for all decisions so far | `docs/research/*.md` |
| 4. Domain modeling | Done: every decision has an ADR naming its rejected options; ADR terms are in the glossary | `GLOSSARY.md`, `docs/adr/` |
| 5. Prototype | In progress: hosted SSE overlay in a real OBS browser source (live updates, dropped network, server restart) | `prototypes/obs-sse/` and the result in ADR 0015 |
| 6. Codebase design | Not started | |
| 7. PRD + issues | Not started | `docs/PRD.md` |

## Where we stopped (2026-12-04)
- The prototype `prototypes/obs-sse/` is built, and its server side passed a curl smoke test: stream, live update, heartbeat, drop, 503/404, crash + restart.
- Finding so far: with a silent response (blackhole), Next sends no headers until the first byte of the body, so only the client watchdog can detect it. Heartbeats must be named events (`event: ping`), not `:` comments, because EventSource never passes comments to JS.
- **Next:** the user runs T1–T10 from `prototypes/obs-sse/README.md` at home, with the server on one PC and OBS on another on the same LAN (`pnpm install && pnpm proto` and the firewall rule from the README). Record the verdict and the OBS/Chromium versions in ADR 0015 (add a "Prototype result" section), then go on to step 6.
- `krkfgc-app` isn't a git repo yet. Before keeping the prototype on a throwaway branch, ask the user about `git init` and the GitHub remote (the repo will be public, ADR 0023).

## Working agreements learned in the session
- The user answers grilling rounds with short replies per question number. In a reply, "agree" means accepting the recommendation.
- Record **every** decision as an ADR, as `initialPrompt.md` asks, not only the decisions that pass the domain-modeling skill's three-gate test.
- The user owns product decisions. For technical choices, recommend one option and let the user confirm.
- Watch context usage. Before it gets tight, update this file so a fresh session can continue.
