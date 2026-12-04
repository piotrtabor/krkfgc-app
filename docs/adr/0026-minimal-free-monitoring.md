# Monitoring is minimal and free

- The app exposes `/api/health`, which also checks the database connection.
- A free external uptime monitor (e.g. UptimeRobot) checks it every 5 minutes and emails on failure.
- The weekly backup job pings a dead-man's switch (e.g. healthchecks.io), so a backup that silently stops running gets noticed.
- Logs are read with `docker compose logs`.

There is no log aggregation, metrics or tracing platform. That would be more to run than a community app needs.

## Considered Options

- **Self-hosted monitoring (e.g. Uptime Kuma on the same VPS).** Rejected: it goes down together with the thing it monitors.
- **A log or metrics platform.** Rejected: more to run than a community app needs.
