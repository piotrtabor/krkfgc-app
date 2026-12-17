---
name: slice
description: Build one issue from docs/issues end to end, from design choices to a PR. Usage: /slice [issue number]
disable-model-invocation: true
---

# Slice

Build one vertical slice: one `docs/issues/NN-*.md`, from its open design choices to a reviewed PR. The user is learning backend through this project, so each step below is also a lesson: explain, then act.

## Steps

While the e2e experiment runs: log every local `pnpm test:e2e` run, reruns included, in `docs/e2e-log.md` (rules there).

1. **Pick.** Use the issue number in the arguments; without one, take the next issue in `docs/progress.md`'s build order. Read the issue, then branch `issue-NN-<short-name>` from an up-to-date `main`. _Done:_ on the branch, and the issue's `Depends on:` are all `done`.

2. **Survey.** Compare the issue's "What to build" with the code: `grep` for what already exists, and read only the ADRs and PRD IDs the issue cites. _Done:_ the user sees a short list of what's left and a numbered list of the design choices it needs, each one a fork where a reasonable person could go two ways.

3. **Choices, one per message.** For each choice: the concept with a small code sketch, the options, one recommendation, then a closing question the user answers. Record each answer before the next choice: in the issue's `## Decisions`, or as an ADR (load `domain-modeling`) when a future reader would likely undo it without knowing why (`docs/adr/README.md`). _Done:_ every choice confirmed and recorded. A choice found later while building goes through this same step.

4. **Build** with `tdd`: each behavior goes red first, then green. Commit each coherent part as it goes green. _Done:_ every "What to build" bullet exists, with its test green.

5. **Verify locally:** `pnpm lint`, `pnpm typecheck`, `pnpm test:int`, `pnpm test:e2e`, showing only summaries and failures. When the slice touches the image, compose or deploy, also run the local production stack (AGENTS.md, "Tests"). _Done:_ all green.

6. **Review** with `code-review`, from `main`, with the issue file as the spec. Fix each real finding test first; show the user any finding you judge not worth fixing, with the reason. _Done:_ every finding fixed or shown.

7. **PR** with `pr`: push, open it, wait for CI. _Done:_ CI green and the PR link in front of the user. Then the user reviews; merging waits for their explicit go.

8. **Close.** Tick only the acceptance checks you verified, and hand the user any check only they can do (OBS, a phone, their accounts). When all are ticked, set `Status: done` and update `docs/progress.md` (where we stopped, what's next), in the PR or a small docs PR. _Done:_ progress says what the next session starts with.
