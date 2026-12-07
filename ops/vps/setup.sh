#!/usr/bin/env bash
#
# Prepares a fresh Ubuntu 26.04 VPS for the KRK FGC app.
# Runs as root on the server. Safe to run again: each step skips what is done.
#
#   ssh root@<ip> "bash -s -- '<deploy public key>'" < ops/vps/setup.sh
#
# Normally started by ops/vps/rebuild-wizard.sh, which passes the key.
#
# What it does:
#   1. Installs Docker Engine and the Compose plugin from Docker's apt repository.
#   2. Caps Docker's log files, so `docker compose logs` (ADR 0026) can't fill the disk.
#   3. Creates the `deploy` user that GitHub Actions logs in as (ADR 0023).
#      It is in the `docker` group, which is root-equivalent: normal for a deploy user.
#   4. SSH: keys only for everyone; root keeps key login.
#   5. Turns on automatic security updates, without automatic reboots
#      (a reboot in the middle of an event would take every overlay down).

set -euo pipefail

DEPLOY_PUBKEY="${1:-}"

log() { printf '\n==> %s\n' "$1"; }

[[ $EUID -eq 0 ]] || { echo "Run as root." >&2; exit 1; }
[[ -n "$DEPLOY_PUBKEY" ]] || { echo "Usage: setup.sh '<deploy public key>'" >&2; exit 1; }
# shellcheck source=/dev/null
. /etc/os-release
[[ "$ID" == "ubuntu" ]] || { echo "Expected Ubuntu, found $ID." >&2; exit 1; }

export DEBIAN_FRONTEND=noninteractive

log "Updating packages"
apt-get update -q
apt-get upgrade -yq
apt-get install -yq ca-certificates curl unattended-upgrades

log "Docker"
if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  cat > /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: ${UBUNTU_CODENAME:-$VERSION_CODENAME}
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
  apt-get update -q
  apt-get install -yq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
else
  echo "already installed"
fi

if [[ ! -f /etc/docker/daemon.json ]]; then
  cat > /etc/docker/daemon.json <<'EOF'
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" }
}
EOF
  systemctl restart docker
fi
systemctl enable --now docker >/dev/null

log "deploy user"
if ! id deploy >/dev/null 2>&1; then
  adduser --disabled-password --gecos "" deploy
fi
usermod -aG docker deploy
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
touch /home/deploy/.ssh/authorized_keys
grep -qxF "$DEPLOY_PUBKEY" /home/deploy/.ssh/authorized_keys \
  || printf '%s\n' "$DEPLOY_PUBKEY" >> /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys

log "SSH: keys only"
# sshd keeps the first value it reads, and drop-ins are read in name order,
# so 10-… wins over the image's 50-cloud-init.conf.
cat > /etc/ssh/sshd_config.d/10-krkfgc.conf <<'EOF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
EOF
sshd -t
systemctl reload ssh 2>/dev/null || systemctl restart ssh

log "Automatic security updates (no automatic reboot)"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
EOF
systemctl enable --now unattended-upgrades >/dev/null

log "Done"
docker --version
docker compose version
if [[ -f /var/run/reboot-required ]]; then
  echo "A reboot is needed to finish updates (kernel). Run: reboot"
fi
