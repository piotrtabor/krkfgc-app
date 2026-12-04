# Rooms are addressed by a readable, immutable slug

Overlay URLs use a human-readable slug that is unique and chosen when the room is created (e.g. `stacja-1`). The slug never changes, so OBS sources keep working. The room's display name can change.

## Considered Options

- **Unguessable IDs (UUID or random).** Rejected: overlays are public and read-only, and they only show what is already on stream, so hiding the URL protects nothing. Readable slugs are easy to type into OBS.
