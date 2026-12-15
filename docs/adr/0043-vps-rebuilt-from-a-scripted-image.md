# The VPS is rebuilt from a fresh Ubuntu 26.04 image and set up by a committed script

The app's server is a Hetzner CPX32 (4 vCPU, 8 GB RAM, x86). It previously ran a small hobby project, so instead of cleaning it up by hand we rebuilt it from a fresh **Ubuntu 26.04 LTS** image. Everything after the rebuild is done by `ops/vps/setup.sh`, run by the guided `ops/vps/rebuild-wizard.sh`, so the server's whole state is written down and a lost server can be rebuilt the same way.

The setup:

- Docker Engine and the Compose plugin come from Docker's own apt repository (it publishes packages for 26.04, checked 2026-12-07).
- Container logs are capped at 3 × 10 MB, because logs are read with `docker compose logs` (0026) and must not fill the disk.
- A `deploy` user, in the `docker` group, is what GitHub Actions logs in as (0023). Its key is used only for deploys.
- SSH accepts keys only. Root keeps key login, so the owner manages the server as root.
- Security updates install automatically, but the server **never reboots on its own**: a reboot during an event would take every overlay offline. Reboots are done by hand, outside events.
- A Hetzner Cloud Firewall allows only ICMP and TCP 22, 80 and 443 in.

## Considered Options

- **Cleaning up the hobby project in place.** Rejected: leftovers (users, cron jobs, a web server on port 80) are easy to miss, and the result can't be reproduced.
- **Ubuntu 24.04 LTS.** Rejected: 26.04 is the current LTS, has had eight months of fixes, and is supported two years longer.
- **Hetzner's "Docker CE" app image.** Rejected: a script in the repo records exactly how the server was built.
- **Disabling root login and adding a separate sudo admin user.** Rejected: slightly safer, but a mistake locks the owner out; with key-only login, root is acceptable for a one-person server.
- **Automatic reboots after kernel updates.** Rejected: see above.
- **A snapshot before the rebuild.** Not needed: the hobby project's data is backed up elsewhere.
