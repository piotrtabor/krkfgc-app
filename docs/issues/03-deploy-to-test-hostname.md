# 03 Deploy to test.krkfgc.pl

Status: done
Covers: P1, P2 (image and deploy part), P8
Depends on: 02

The app from 01 and 02 runs on the VPS at `https://test.krkfgc.pl`, and an overlay in OBS on a station PC updates over the internet.

## What to build

- **Your step:** add an `A` record `test.krkfgc.pl` pointing at the VPS IP (0045).
- A production Dockerfile (Next.js standalone output, non-root user).
- A GitHub Actions workflow that builds the image on every push to `main` and pushes it to GHCR (0023).
- A production `docker-compose.yml`: app, Postgres, Caddy with automatic TLS and the limits in 0016 (0012). Only Caddy publishes ports (80, 443). The login limit trusts the last `X-Forwarded-For` entry because Caddy adds it (`src/limits/clientIp.ts`, 0057), so a client that reached the app directly could fake its IP.
- The public hostname as one setting that feeds Payload's server URL, Caddy's site address and the overlay URLs (0042).
- A manual `workflow_dispatch` deploy workflow that connects over SSH and runs `docker compose pull && docker compose up -d`. Secrets live in GitHub encrypted secrets and on the VPS only.
- The seed runs on the first deploy (P5).

## Acceptance checks

- [x] `https://test.krkfgc.pl/login` loads with a valid certificate.
- [x] Running the deploy workflow updates the app on the VPS; nothing is built on the VPS.
- [x] OBS on a station PC shows the scoreboard overlay; a save from a phone appears within a second. This checks that SSE isn't buffered on the way through Caddy (Caddy should flush `text/event-stream` immediately, `docs/research/realtime-and-obs.md`).
- [x] Data survives `docker compose down && up -d`.
- [x] From outside the VPS, the app's port (3000) and Postgres's port (5432) refuse connections; only 80 and 443 answer.
- [x] After signing in at `https://test.krkfgc.pl/login`, the browser's dev tools show the session cookie with `Secure` and `HttpOnly`.
- [x] Changing the hostname setting changes all three places; there is no other copy of the hostname in the code. Checked 2026-12-14 for Caddy and Payload; the copyable overlay URLs arrive in issue 04 through `siteUrl()`.

## Decisions

Made while planning this issue (2026-12-14); too small for an ADR (`docs/adr/README.md`).

- **Migrations run at app startup** through the Postgres adapter's `prodMigrations`, which runs pending migrations in `db.connect()`, before the app serves requests. A failed migration stops the app from starting, so it shows in `docker compose logs` at once. Development keeps `push`. CI fails when a collection changed but no migration was committed. Rejected: a one-shot `payload migrate` container, which needs the Payload CLI and `tsx` that the standalone image leaves out.
- **The app seeds itself at startup, only into an empty library** (no games), in `onInit`, which runs after the migrations (P5). Rejected: seeding on every startup, which would bring back a game deleted in `/admin`; and a manual seed command after the first deploy. A game added to `seed-data.local.json` later doesn't reach a library that has games: add it in `/admin` (0007).
- **The hostname is one runtime env var, `SITE_HOSTNAME`,** in the VPS's `.env`, read by the Caddyfile, `payload.config.ts` and `siteUrl()`. Never in `next.config.ts` or a `NEXT_PUBLIC_` var: both are frozen at build time, and the cutover to `krkfgc.pl` must not need a new image (0042). Uploads and overlays use relative paths, so they are same-origin and need neither CORS nor the hostname; `next/image`, if used, needs only `images.localPatterns`. The copyable overlay URLs come with issue 04 and use `siteUrl()`.
- **The deploy workflow copies `ops/prod/` to the VPS on every deploy**, so the server runs the compose file and Caddyfile from the same commit as the image. Only `.env` and `seed-data.local.json` are put there by hand. Rejected: a git clone on the VPS (a second copy that drifts if edited there), and copying the files once by hand.
- **Images are tagged `sha-<commit>`.** The deploy runs the newest `main` commit by default, or a commit typed in for a rollback, and writes `IMAGE_TAG` into the VPS's `.env`, so a manual `docker compose up -d` there keeps that version. Rejected: one moving `:main` tag, which hides what runs and makes a rollback wait for a new build.
- **Deploy secrets live in a `production` environment with the owner as required reviewer.** Only the deploy job can read the SSH key, and approving gives a moment to check that no event is running (0023). Rejected: repository secrets, which every workflow can read.
- **The first admin comes from `FIRST_ADMIN_EMAIL` and `FIRST_ADMIN_PASSWORD`** in the VPS's `.env`, created in `onInit` only when there are no users, so `/admin`'s create-first-user form never shows in production. Certificate Transparency logs publish every new hostname, and bots probe them within minutes, so the first visitor to an empty `/admin` could be a stranger (0056). The password line is removed from `.env` after the first start. Rejected: opening `/admin` right after the deploy (a race), and a server-side CLI command (needs a CLI the image doesn't have).
