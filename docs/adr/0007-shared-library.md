# Images and games live in a shared library; rooms select from it

The **library** holds the things that are worth sharing between rooms:

- **games**, each with a name, a short code, a dashboard screenshot and its HUD layout numbers;
- **logos**;
- **marquee images**;
- **box images**.

Any member can add or edit library items. A member adds a new game by entering its HUD layout as number fields, with no deploy and no developer. Deleting an item that any room or theme uses is blocked, and the message lists who uses it. Editing an item takes effect live in every room that uses it: asset URLs carry a content version, so caches are never stale, and saving an item resends the snapshot of every affected room.

Short texts (tips, title presets) are **not** library items. They are lists of text inside a theme or a room. Making them shared items would add select and in-use checks with no benefit.

## Considered Options

- **Per-room uploads.** Rejected: the same files would be uploaded for every room, and the copies would drift apart.
- **Game layouts in code.** Rejected: adding a game would need a developer and a deploy.
