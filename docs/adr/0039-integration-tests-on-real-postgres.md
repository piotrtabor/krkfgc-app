# Server code is tested against a real Postgres in Docker

Tests run on Vitest, as in the official Payload 3 templates. Pure modules (Live state, Theme, the snapshot projection, the draft reducer) get plain unit tests. Modules that talk to Payload (Room commands, Snapshot, Library hooks, Room broadcast) get integration tests against a real Postgres, the same version as production (0012). Locally it is a test service in Docker Compose; in CI it is a GitHub Actions `services: postgres` container. Each test creates its own rooms with unique slugs, so tests don't share data and nothing is wiped between them. (Changed by 0054: the test database is now reset at the start of each run.) End-to-end tests (Playwright) stay few, starting with one for the first tracer bullet; more are decided per issue.

## Considered Options

- **Mocking Payload.** Rejected: a mock encodes our assumptions about Payload instead of checking them. The partial-write behavior in 0035 was a wrong guess until the source was read, and a mock would have passed with it.
- **PGlite (Postgres in WebAssembly, no Docker).** Rejected: support in Payload's Postgres adapter is unverified, and the tests would run on a database production never uses.
