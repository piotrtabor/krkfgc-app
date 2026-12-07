# Feeds send full snapshots; the client keeps unchanged parts and memoizes sections

Every feed message carries the room's full snapshot, not a diff. It is a few kilobytes, sent a few times a minute, and it keeps reloads and reconnects harmless (0015).

To stop updates from restarting things that move (the marquee, the tip rotation, image loads), the Room feed client applies **structural sharing**: each new snapshot reuses the previous snapshot's objects wherever they are deep-equal, as TanStack Query's `replaceEqualDeep` does. The overlay's sections (marquee, tips, scoreboard boxes, countdown) are memoized on their slice of the snapshot. A score save then only re-renders the scoreboard boxes. A renderer test checks that a score-only change doesn't restart the tips rotation or the marquee.

## Considered Options

- **Sending diffs (patches) instead of snapshots.** Rejected: missed or reordered patches would need recovery logic, for no visible gain at this size.
- **Full snapshots with no structural sharing.** Rejected: every update would hand components new objects, and effects keyed on them (tip rotation) would restart.
