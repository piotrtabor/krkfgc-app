#!/usr/bin/env bash
# The weekly backup (P3, 0012): the database and the media volume, to the
# Storage Box through restic, keeping 8 weeks. Run by cron (ops/prod/crontab).
# The result goes to the dead-man's switch (0026): exit status and the log's
# end, so a failed or missing run sends an email.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p backup-work

ping_url=$(sed -n 's/^BACKUP_PING_URL=//p' .env | tail -n 1)
log=backup-work/last-run.log

run() {
  echo "Backup started $(date -u +%FT%TZ)"
  # The dump holds members' data: removed when the run's subshell exits,
  # whether the run succeeded or not.
  trap 'rm -f backup-work/krkfgc.sql' EXIT
  # Plain SQL: restic deduplicates it well week to week, and a restore is
  # one psql command. pg_dump reads one consistent snapshot while the app runs.
  docker compose exec -T postgres pg_dump -U krkfgc --no-owner krkfgc > backup-work/krkfgc.sql
  ./restic.sh backup --tag weekly /backup-work/krkfgc.sql /media
  ./restic.sh forget --tag weekly --keep-weekly 8 --prune
  ./restic.sh check
  echo "Backup finished $(date -u +%FT%TZ)"
}

# `set -e` is ignored inside an `if` condition, so the subshell runs on its
# own and its status is read afterwards.
set +e
(
  set -e
  run
) > "$log" 2>&1
status=$?
set -e

cat "$log"
if [[ -n $ping_url ]]; then
  # healthchecks.io: /0 is success, any other number is a failure.
  curl -fsS -m 10 --retry 3 -o /dev/null --data-binary @<(tail -c 10000 "$log") "$ping_url/$status" \
    || echo "Could not ping the dead-man's switch" >&2
fi
exit "$status"
