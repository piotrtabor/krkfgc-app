# 04 Rooms page

Status: todo
Covers: R1, R2, R4, R5, R6, R7, F9
Depends on: 02

The real `/rooms` page, where a member sets up a station.

**Already built in issue 16:** the rooms table (name, slug, newest first), search, the Dashboard and Preview overlay icon buttons, and the "+" dialog that creates a room from a name and slug. Build on those; don't rebuild them.

## What to build

- Table columns for each room's creator and theme name (0029).
- Per room: both overlay URLs with a copy button, and the OBS hint (a browser source sized to the room's resolution). The customization link comes with its page in issue 10.
- The create dialog gets a starting theme (default bijatyki).
- Rename a room (`renameRoom`); the slug never changes (0005, 0006).
- Delete a room (`deleteRoom`), only for its creator or an admin (`canDeleteRoom`, 0005).
- Any member opens any room's dashboard and customization (0005).
- Rooms are written only through Room commands: Payload's REST API denies writes to rooms (GraphQL is disabled, 0052), and `/admin` shows rooms read-only to admins (0038).

## Acceptance checks

- [ ] A member creates, renames and opens a room; the copied overlay URL works in OBS.
- [ ] A member who didn't create a room and isn't an admin gets no Delete action, and the command returns `forbidden`.
- [ ] Integration test: `PATCH /api/rooms/:id` as a member returns 403 (0038).
- [ ] The slug can't be changed through any UI or API.
