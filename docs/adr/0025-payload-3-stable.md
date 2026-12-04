# v1 is built on Payload 3.x stable, not the 4.0 beta

When planning (2026-12-04), Payload 3.94.2 is the latest stable release, and 4.0 is at beta 12 with GitHub `main` already on 4.0. v1 is built on 3.x because it has to work at live events, and a beta can break between releases. Upgrading to 4 is planned as a separate piece of work after v1, once 4 is stable. All Payload research and template references come from the 3.x branch.

## Considered Options

- **Starting on the Payload 4.0 beta to avoid a later migration.** Rejected: a beta's breaking changes are a risk at live events, and one planned upgrade is cheaper.
