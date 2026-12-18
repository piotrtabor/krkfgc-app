#!/usr/bin/env bash
# Runs restic against the Storage Box repository with the settings in .env.
# backup.sh uses it, and so does a restore by hand (docs/ops/backups.md).
# restic runs as its official image because the deploy user can't install
# packages (issue 13).
#
#   ./restic.sh snapshots
#   ./restic.sh restore latest --target /backup-work/restore
#
# Inside the container, /backup-work is ~/krkfgc/backup-work and /media is
# the app's media volume (read-only).
set -euo pipefail
cd "$(dirname "$0")"

env_value() { sed -n "s/^$1=//p" .env | tail -n 1; }
RESTIC_REPOSITORY=$(env_value RESTIC_REPOSITORY)
RESTIC_PASSWORD=$(env_value RESTIC_PASSWORD)
: "${RESTIC_REPOSITORY:?set RESTIC_REPOSITORY in .env}"
: "${RESTIC_PASSWORD:?set RESTIC_PASSWORD in .env}"
export RESTIC_REPOSITORY RESTIC_PASSWORD

mkdir -p backup-work
# A fixed hostname, so every week's snapshot belongs to one group for `forget`.
# The key and known_hosts are mounted at /ssh, not ~/.ssh: ssh refuses a
# config file owned by another user, and the container runs as root.
exec docker run --rm -i \
  --hostname krkfgc \
  -e RESTIC_REPOSITORY -e RESTIC_PASSWORD \
  -v "$HOME/.ssh:/ssh:ro" \
  -v "$PWD/backup-work:/backup-work" \
  -v krkfgc_media:/media:ro \
  -v krkfgc_restic-cache:/root/.cache/restic \
  restic/restic:0.20.0 \
  -o sftp.args='-i /ssh/storagebox -o UserKnownHostsFile=/ssh/known_hosts -o StrictHostKeyChecking=yes' \
  "$@"
