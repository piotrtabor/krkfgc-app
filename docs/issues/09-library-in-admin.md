# 09 Library in /admin

Status: todo
Covers: L1, L2, L3, L4, L5, L6, D1 (the logo), O1 (the logo)
Depends on: 05

Members manage games, logos, marquee images and box images in `/admin`, without a developer or a deploy.

## What to build

- Games complete in `/admin`: name, short code, dashboard screenshot and HUD layout numbers, all required (0007, 0034).
- Logos, MarqueeImages and BoxImages collections (0007, 0024).
- The scoreboard logo, moved here from 05: the room's logos (`createRoom` fills them with defaults until customization (10)), a logo dropdown in the dashboard's scoreboard tab, part of its draft and its save, and the logo on the scoreboard overlay at the game's `logoTop` (0008, 0047).
- `findUsages(collection, id)`; a `beforeDelete` hook blocks deleting an item in use and lists the rooms and themes that use it.
- An `afterChange` hook finds the affected rooms and calls `notifyRoomsChanged`, so edits reach overlays live.
- `assetUrl(doc)` adds a content version to asset URLs, so caches are never stale.
- Uploads are at most 10 MB; SVG is allowed (0016, 0021).
- Every uploaded file is served with `Content-Security-Policy: sandbox` and `X-Content-Type-Options: nosniff` (0021).
- Open question: sharp is not in the Payload config (0052). Check whether Payload still records an image's width and height without it, and whether the library wants thumbnails (for example of game screenshots). Add sharp back only if either needs it.
- Decide how the library's starting images get in: the bijatyki, kusoge and krashout logos, the 6 marquee images and the box SVGs in the old app's `src/assets/` (a private repo). They can't be committed to this public repo: either a gitignored seed folder next to `seed-data.local.json`, or one upload in `/admin` after the cutover.

## Acceptance checks

- [ ] A member adds a new game in `/admin`, and it can be picked on a dashboard right away.
- [ ] Replacing a logo's image updates an open overlay without a reload, and the URL changes.
- [ ] A logo picked on the dashboard shows on the scoreboard overlay after Save, and its dropdown follows a remote change when there is no draft.
- [ ] Deleting a game a room uses is refused, with the room's name in the message.
- [ ] An 11 MB upload is refused.
- [ ] An uploaded SVG's response has both headers (integration test).
