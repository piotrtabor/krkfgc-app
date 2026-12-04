# Postgres is the database, backed up weekly

Payload runs on its Postgres adapter, with Postgres in Docker next to the app. Every Wednesday night we back up the database (`pg_dump`) and the media volume. The backup is copied off the server to a Hetzner Storage Box (about €4/month), and the last 8 weeks are kept. Restoring from a backup is tested once before v1 goes live.

## Considered Options

- **SQLite.** Rejected: in Payload's SQLite adapter, transactions are off by default and not recommended (see `docs/research/payload-v3.md`). It also allows only one writer. Postgres is the sturdier base for the future webpage and CMS, and supports LISTEN/NOTIFY if we ever run more than one process.
- **Nightly backups.** Rejected as overkill: data changes slowly outside events.
