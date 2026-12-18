# Live state is stored on the Room document

A room's live state lives on its Room document, as two groups next to the customization: `liveScoreboard` and `liveBreak`, each with its own "last saved by / at". A save replaces one group (0009). One read of the room, with related library items populated, gives everything the snapshot needs.

Saves to one room are queued: every room command reads and writes the room inside `withRoomLock(slug, …)` (`src/rooms/lock.ts`), so a save starts only after the previous save to that room has finished. Saves to different rooms don't wait for each other. The lock lives in the Node process. It is enough because every room write goes through a room command (0038), and the app runs as one process on one VPS (0016).

**Corrected 2026-12-18 (issue 10).** This ADR first said no lock was needed, because Payload 3.x `update` writes only the submitted fields. That was read in the source, not run, and it is wrong. Before validation, Payload's `beforeValidate` fills every field the update didn't send with the value it read at the start (`getFallbackValue` in `fields/hooks/beforeValidate`), so `db.updateOne` receives the whole document. Two saves that start together each read the same old room, and the one that writes last puts back the other's old values. The integration test this ADR asked for (`tests/int/room-race.int.spec.ts`) lost a save on its first round. With the lock, it passes.

## Considered Options

- **A separate LiveState collection.** Rejected: two reads and a link per snapshot, and the two reads could straddle a save, with nothing gained for one live state per room.
- **A database row lock (`SELECT … FOR UPDATE`) in a transaction around every room command.** Rejected for now: the per-process lock is about 15 lines, and a row lock means passing a Payload transaction through every call. It is the next step if the app ever runs as more than one process.
- **Writing groups directly through Drizzle.** Rejected: it would bypass Payload's validation and hooks.
- **No lock, relying on Payload writing only submitted fields.** The first version of this ADR. Rejected once the race test showed Payload writes the whole document (above).
