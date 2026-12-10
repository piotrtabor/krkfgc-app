# Node 26 LTS and Postgres 18, with a separate test database

Decided while building issue 01 (2026-12-10).

- **Node 26** (pinned in `.nvmrc`). Payload 3.95 supports Node `^22.23.5 || ^24.22.3 || >=26.13.1` and not the odd-numbered 25. Node 26 is the current LTS. The production image (issue 03) uses the same major version.
- **Postgres 18** in development, CI and production, so tests run on the version production uses (0039).
- **Integration tests use their own database**, `krkfgc_test`, next to the development database `krkfgc` in the same container. Tests never touch development data, and development data never makes a test pass.
- **Host port 5433** for the development Postgres, because developer machines often already run a Postgres on 5432.

## Considered Options

- **Node 24 LTS.** Not chosen: also supported, but older; 26 has the longer support window.
- **Postgres 19.** Rejected for now: support in Payload's Postgres adapter is unverified.
- **One shared database for development and tests.** Rejected: tests would pile rooms into the data the developer looks at, and a dev-only row could make a test pass by accident.
