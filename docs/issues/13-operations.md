# 13 Operations: backups and health

Status: todo
Covers: P3, P4, X2
Depends on: 03

The deployed app is backed up and watched. The Discord redirect (P6) is issue 15's.

## What to build

- A weekly backup every Wednesday night: database dump and media volume to a Hetzner Storage Box, keeping 8 weeks. The job pings a dead-man's switch (0012, 0026).
- `/api/health`, which checks the database. A free external monitor checks it every 5 minutes and emails on failure (0026).
- A short restore guide in the repo.

## Acceptance checks

- [ ] A backup appears on the Storage Box, and the dead-man's switch shows the ping.
- [ ] X2: a backup has been restored once on a clean database, following the guide.
- [ ] Stopping Postgres makes `/api/health` fail and the monitor sends an email.

## Decisions

- **`/api/health` runs `select 1` through Payload's pool, with a 3 s timeout.** It answers 200 `{ ok: true }` or 503 `{ ok: false }`, never cached. The route is public, so the error is logged on the server, not sent. Rejected: a Payload query (goes through access control, fails for reasons other than "down"); a Payload custom endpoint (a plain Next route does the job).
- **The backup runs from the `deploy` user's crontab, Thursday 02:00 UTC** (after a Wednesday event). The schedule is `ops/prod/crontab`, installed by the deploy workflow, so it lives in the repo. `deploy` is in the `docker` group, so no root setup is needed. A run missed while the server is off isn't caught up; the dead-man's switch reports it. Rejected: a backup container in compose (a third-party image holding the Docker socket, and it hides the steps a restore repeats by hand); a scheduled GitHub Action (every run needs the `production` approval, and GitHub turns schedules off after 60 days without activity).
- **restic sends the backup to the Storage Box** over SFTP: it encrypts, deduplicates, keeps 8 weekly snapshots (`forget --keep-weekly 8 --prune`) and checks the repository. It runs as the official `restic/restic` image, version pinned in the repo, because `deploy` can't install packages. The repository password is in the VPS `.env` and in the user's password manager: without it no backup can be read, and the VPS copy dies with the VPS. This also settles encryption. Rejected: plain dated files mirrored with `rsync --delete` (8 copies on the VPS disk too, and encryption and integrity checks would each be one more step).
