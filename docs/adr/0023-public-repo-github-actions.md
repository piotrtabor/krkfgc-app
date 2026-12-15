# The repo is public on GitHub; Actions builds and deploys

The code lives in a public GitHub repo. GitHub Actions:

- runs CI (lint, typecheck, tests);
- builds the Docker image on every push to `main` and pushes it to GHCR;
- deploys through a manual `workflow_dispatch` workflow, which connects to the VPS over SSH and runs `docker compose pull && up -d`.

Builds never run on the VPS, so a deploy can't slow down a live event, and there are no deploys during events. Being public makes Actions minutes and GHCR free, and it's the only option on the Free plan that allows a deploy-approval gate (see `docs/research/github-actions-costs.md`). Secrets live only in GitHub encrypted secrets and on the VPS. Private content, such as the community's inside-joke tips, never enters the repo.

## Considered Options

- **A private repo.** Rejected: it would also cost €0 today, but there's no approval gate on the Free plan, it depends on GHCR staying free for private images, and the code has nothing to hide.
- **Building on the VPS.** Rejected: a 2–4 GB build would compete with a live event.
