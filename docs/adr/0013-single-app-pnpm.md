# One Next.js app, no monorepo yet, pnpm from day one

v1 is a single Payload + Next.js app. Route groups keep its parts apart: the overlay pages, the Payload admin, and later the webpage. We move to a pnpm-workspaces monorepo when a second deployable exists (most likely the Discord bot). We use pnpm from the start so that the switch to a monorepo is only a restructure, not a change of tooling.

## Considered Options

- **A separate app for the future webpage.** Rejected: it would share the same Payload instance and database anyway.
- **Monorepo now.** Rejected: nothing to split yet.
