# v1 has no offline mode; VPS outages are handled by procedure

If the VPS goes down during an event:
1. Overlays keep showing their last state and reconnect on their own.
2. The old local overlay app remains a documented plan B for one release cycle.
3. A pre-event checklist has each station open its overlays early.

An offline/local mode is a future feature.

## Considered Options

- **An offline/local mode in v1 (a local server that takes over when the VPS is down).** Deferred: it brings back the per-station setup that v1 removes, for a failure that a plan B covers.
- **A second VPS for failover.** Rejected: twice the operations work for a community app.
