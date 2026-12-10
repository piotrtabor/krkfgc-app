# The first slice runs locally; sign-in and deployment follow

The first vertical slice (`docs/issues/01-...`) puts one room's scoreboard on an overlay end to end on a developer machine: seed, create a room, a plain dashboard, Save, the overlay updates, with one Playwright test and CI. It has no sign-in and no deployment. Room commands still take an `actor`; in slice 01 it is a fixed dev member.

Slice 02 adds sign-in and replaces the dev member. Slice 03 deploys to `test.krkfgc.pl`. Sign-in comes before deployment so the public URL is never open for writes.

The user is learning backend development through this project, so each slice brings one new area: the app's data flow, then auth, then servers.

## Considered Options

- **Sign-in and deployment inside the first slice.** Rejected: it proves the real-server path earliest, but it makes the first issue large and mixes three new areas at once.
- **Deployment first, sign-in later.** Rejected: the dashboard would be writable by anyone on the internet in between.
