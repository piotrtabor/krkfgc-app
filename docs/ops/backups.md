# Backups, restore and monitoring

Every Thursday at 02:00 UTC, the `deploy` user's cron runs `~/krkfgc/backup.sh` on the VPS (P3, 0012, issue 13). It dumps the database, backs up the dump and the `media` volume to the Hetzner Storage Box with restic, keeps 8 weekly snapshots, and checks the repository. Then it pings healthchecks.io with its exit status. A failed run, or a run that never happens, sends an email. UptimeRobot checks `/api/health` every 5 minutes (P4, 0026).

All commands below run on the VPS as `deploy`, in `~/krkfgc`. `./restic.sh` runs restic with the settings in `.env`. Inside its container, `/backup-work` is `~/krkfgc/backup-work` and `/media` is the media volume (read-only).

## One-time setup

1. **Storage Box.** Order one in Hetzner's console (the smallest is enough). Under its settings, turn on **SSH support**. Note its user (`u123456`) and its host (`u123456.your-storagebox.de`).
2. **A key for the box**, made on the VPS as `deploy`:
   ```sh
   ssh-keygen -t ed25519 -f ~/.ssh/storagebox -N '' -C krkfgc-backup
   cat ~/.ssh/storagebox.pub | ssh -p 23 u123456@u123456.your-storagebox.de install-ssh-key
   ssh-keyscan -p 23 u123456.your-storagebox.de >> ~/.ssh/known_hosts
   ```
   The second line asks for the box's password once. The third pins the box's host key: restic refuses a box whose key changes.
3. **healthchecks.io.** Create a check with the schedule `0 2 * * 4`, time zone UTC, and a grace time of 2 hours. Turn on email for it, and copy its ping URL.
4. **`.env`.** Add these lines (`ops/prod/.env.example` explains each one). Then put `RESTIC_PASSWORD` in your password manager too: without it no backup can be read.
   ```sh
   RESTIC_REPOSITORY=sftp://u123456@u123456.your-storagebox.de:23/krkfgc
   RESTIC_PASSWORD=<openssl rand -hex 32>
   BACKUP_PING_URL=https://hc-ping.com/<uuid>
   ```
5. **The repository:** `./restic.sh init`.
6. **Deploy once.** The deploy copies `backup.sh` and `restic.sh` and installs the crontab. Check it with `crontab -l`.
7. **First backup, by hand:** `./backup.sh`. It ends with `Backup finished`, and healthchecks.io shows the ping.
8. **UptimeRobot.** Add an HTTP(S) monitor for `https://<SITE_HOSTNAME>/api/health`, every 5 minutes, alerting your email. A healthy app answers `200 {"ok":true}`, and `503 {"ok":false}` when the database is down.

The VPS clock must be UTC (`timedatectl`). It is on Hetzner's Ubuntu images.

## Checking

- `./restic.sh snapshots`: one snapshot a week, the newest 8.
- `cat backup-work/last-run.log`: the last run's output. `backup.log` has every cron run's output.
- A backup run by hand in the same week as the cron run: `forget` keeps one snapshot per week, the newest, so the next run in that week replaces it.
- healthchecks.io's page for the check: each ping, with the log's end as its body.

## Restore

This works on the same VPS (bad data) or on a new one (after `ops/vps/setup.sh` and a deploy). It replaces the whole database and the media volume with a snapshot's.

1. **On a new VPS only:** do setup steps 2 and 4 with the same `RESTIC_REPOSITORY` and `RESTIC_PASSWORD`, not step 5, and run `docker compose up -d postgres`.
2. **Get the snapshot.** `latest`, or an ID from `./restic.sh snapshots`:
   ```sh
   docker run --rm -v "$PWD/backup-work:/w" alpine rm -rf /w/restore
   ./restic.sh restore latest --target /backup-work/restore
   ```
   The dump lands in `backup-work/restore/backup-work/krkfgc.sql`, and the files in `backup-work/restore/media/`. restic runs as root and makes `restore/` readable by root only, so the next steps read it through a container.
3. **Stop the app,** so nothing writes during the restore: `docker compose stop app`.
4. **The database.** Replace it with an empty one, then load the dump:
   ```sh
   docker compose exec -T postgres dropdb -U krkfgc --if-exists --force krkfgc
   docker compose exec -T postgres createdb -U krkfgc krkfgc
   docker run --rm -v "$PWD/backup-work:/w:ro" alpine cat /w/restore/backup-work/krkfgc.sql \
     | docker compose exec -T postgres psql -U krkfgc -d krkfgc -v ON_ERROR_STOP=1 -q > /dev/null
   ```
5. **The media volume:**
   ```sh
   docker run --rm -v krkfgc_media:/media -v "$PWD/backup-work/restore/media:/from:ro" \
     alpine sh -c 'find /media -mindepth 1 -delete && cp -a /from/. /media/'
   ```
6. **Start everything:** `docker compose up -d`. The dump holds the migrations table, so the app runs only migrations newer than the backup.
7. **Check:** sign in, open `/rooms`, and open a room's overlay.
8. **Remove the restored copy,** which holds members' data. restic wrote it as root, so it is removed through a container:
   ```sh
   docker run --rm -v "$PWD/backup-work:/w" alpine rm -rf /w/restore
   ```

## Restore log

X2 requires one restore on a clean database before v1. Note each rehearsal here.

| Date       | Where                                                      | Snapshot   | Result                                                                                                                         |
| ---------- | ---------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-18 | test.krkfgc.pl (same VPS, database dropped and re-created) | `49097d91` | Worked: sign-in and `/rooms` as before. Found that the restore folder is root-only; the guide now reads it through a container |
