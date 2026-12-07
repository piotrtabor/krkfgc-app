# Issues are Markdown files in the repo

The work is tracked as Markdown files in `docs/issues/`, one file per vertical slice. Each file is named by its order (`01-scoreboard-on-stream.md`). It holds a `Status:` line (`todo`, `in progress` or `done`), the PRD requirement IDs it covers, what to build, and its acceptance checks. The PR that finishes an issue also sets its status to `done`, so the status changes in the same commit as the code. The issues are reviewed and committed like the ADRs, and agents read them offline with the rest of the docs.

This is a small app built by a few people from the community. We don't expect outside contributors to report or pick up issues, so GitHub's issue tracker adds a second place to look without a real audience.

## Considered Options

- **GitHub Issues in the public repo, with a v1 milestone.** Rejected: PRs would close issues automatically and show progress, but nobody outside the core group is expected to use the tracker, and it would split the plan between the repo and GitHub. It also needs the `gh` CLI set up.
