# Live state is stored on the Room document

A room's live state lives on its Room document, as two groups next to the customization: `liveScoreboard` and `liveBreak`, each with its own "last saved by / at". A save replaces one group (0009). One read of the room, with related library items populated, gives everything the snapshot needs.

Concurrent saves to different groups of one room don't overwrite each other, so no row lock is needed. Payload 3.x `update` reads the whole document for hooks and validation, but writes only the submitted fields: `db.updateOne` receives only the processed incoming data (`collections/operations/utilities/update.ts`), and the Postgres adapter updates only those columns (`drizzle/src/upsertRow/index.ts`). This was read in the 3.x source, not run, so an integration test checks it: a scoreboard save and a customization save racing on the same room must both survive.

## Considered Options

- **A separate LiveState collection.** Rejected: two reads and a link per snapshot, and the two reads could straddle a save, with nothing gained for one live state per room.
- **A row lock (`SELECT … FOR UPDATE`) around every room save.** Rejected: Payload writes only the submitted columns, so saves to different groups don't clash.
- **Writing groups directly through Drizzle.** Rejected: it would bypass Payload's validation and hooks for no gain.
