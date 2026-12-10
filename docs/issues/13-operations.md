# 13 Operations: backups, health, Discord redirect

Status: todo
Covers: P3, P4, P6, X2
Depends on: 03

The deployed app is backed up, watched, and keeps the Discord redirect.

## What to build

- A weekly backup every Wednesday night: database dump and media volume to a Hetzner Storage Box, keeping 8 weeks. The job pings a dead-man's switch (0012, 0026).
- `/api/health`, which checks the database. A free external monitor checks it every 5 minutes and emails on failure (0026).
- `/` redirects to the Discord invite (0020).
- A short restore guide in the repo.

## Acceptance checks

- [ ] A backup appears on the Storage Box, and the dead-man's switch shows the ping.
- [ ] X2: a backup has been restored once on a clean database, following the guide.
- [ ] Stopping Postgres makes `/api/health` fail and the monitor sends an email.
- [ ] `https://test.krkfgc.pl/` redirects to the Discord invite.
