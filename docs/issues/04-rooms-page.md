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
- [x] Integration test: `PATCH /api/rooms/:id` as a member returns 403 (0038).
- [x] The slug can't be changed through any UI or API.

## Decisions

- **`Actor` carries `isAdmin`** (2026-12-18). `currentMember` and `refreshedToken` already load the user row, so they fill `isAdmin` from `role`; `canDeleteRoom(actor, room)` is a pure rule in `src/rooms/rules.ts`, and the rooms page uses the same value to hide Delete. The role is read on every request, so a demoted admin loses it at the next click. Rejected: `deleteRoom` reading the role itself (an extra query, and the page would still need the role).
- **A deleted room's slug is free again** (2026-12-18). `deleteRoom` deletes, then notifies; open overlays get `not-found`, go blank and keep waiting, so a new room with the same slug draws on them at once (0048). The dashboard shows "This room was deleted." Delete and create again is how a station is reset. Rejected: reserving deleted slugs for good (a table of tombstones, and a "slug taken" for a room nobody sees).
- **Room details live in an expandable row** (2026-12-18, the user's pick). Each row gets an expand button; the panel under it shows the creator, the theme name, the OBS hint ("Browser source: 1920 × 1080", from the room's resolution) and both overlay URLs with copy buttons. The row itself keeps name, slug and the action icons, and the old "copy scoreboard URL" icon moves into the panel. Rejected: Creator and Theme columns with an OBS popover (more columns to squeeze on a phone), and everything in the row (two look-alike copy icons).
- **Rename and Delete sit in the expanded panel; Rename opens a dialog** (2026-12-18). `RenameRoomForm` follows `CreateRoomForm` (`useActionState`, field errors under the input); `renameRoom(actor, { slug, name })` takes only a name, so no path changes the slug, and it saves inside `withRoomLock`. It doesn't notify: no feed snapshot carries the room's name (found while building; the review flagged the old wording). The panel also lists the dashboard URL with a copy button, next to both overlay URLs, for sending a station to a phone (the user's addition). Rejected: inline editing in the row (more client code, easy to start by accident on a phone).
- **Delete asks in a confirm dialog** (2026-12-18). shadcn's `AlertDialog`: "Delete “Stacja 1”? Overlays using stacja-1 go blank. This can't be undone.", Cancel and a red Delete room. Rejected: typing the slug to confirm (slows the normal case; rooms are deleted between events, and event mode is deferred).
- **Rooms are readable by admins only through Payload** (2026-12-18, agreed with the test plan). `Rooms.access.read` is `adminsOnly`, so `/admin` lists rooms to admins only (read-only, 0038) and `GET /api/rooms` as a member is a 403. Members see rooms only through our pages, which read with the Local API. Nothing reads rooms with a member's access: `findUsages` uses `overrideAccess`.
- **Not tested in a browser: a member who didn't create a room sees no Delete** (review, 2026-12-18). The e2e member can only create rooms of its own. The page hides Delete with the same `canDeleteRoom` the unit tests cover, and `deleteRoom` returns `forbidden` (integration test).
