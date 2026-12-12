# 03 Deploy to test.krkfgc.pl

Status: todo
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

- [ ] `https://test.krkfgc.pl/login` loads with a valid certificate.
- [ ] Running the deploy workflow updates the app on the VPS; nothing is built on the VPS.
- [ ] OBS on a station PC shows the scoreboard overlay; a save from a phone appears within a second. This checks that SSE isn't buffered on the way through Caddy (Caddy should flush `text/event-stream` immediately, `docs/research/realtime-and-obs.md`).
- [ ] Data survives `docker compose down && up -d`.
- [ ] From outside the VPS, the app's port (3000) and Postgres's port (5432) refuse connections; only 80 and 443 answer.
- [ ] After signing in at `https://test.krkfgc.pl/login`, the browser's dev tools show the session cookie with `Secure` and `HttpOnly`.
- [ ] Changing the hostname setting changes all three places; there is no other copy of the hostname in the code.
