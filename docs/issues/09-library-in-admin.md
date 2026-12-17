# 09 Library in /admin

Status: done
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

- [x] A member adds a new game in `/admin`, and every room created after it offers it on the dashboard (`tests/int/rooms.int.spec.ts`). Existing rooms get it through customization (10).
- [x] Replacing a logo's image updates an open overlay without a reload, and the URL changes.
- [x] A logo picked on the dashboard shows on the scoreboard overlay after Save, and its dropdown follows a remote change when there is no draft.
- [x] Deleting a game a room uses (shows on its scoreboard) is refused, with the room's name in the message. A game a room only offers is deleted and leaves the room's list (`tests/int/usages.int.spec.ts`).
- [x] An 11 MB upload is refused.
- [x] An uploaded SVG's response has both headers (integration test).

## Decisions

- **Uploaded files live on a Docker volume** (2026-12-16). Volume `media`, mounted at `/app/media`, with one subfolder per collection. Locally `media/` sits in the project and is gitignored (0027). ADR 0012's weekly backup already covers "the media volume" (issue 13). Rejected: S3-compatible object storage (a paid service and its keys, for one server and a few dozen images); files inside Postgres (no official adapter, and custom code to serve them).
- **No sharp: Payload's own probe gives the image size** (2026-12-16). Payload 3.95 reads `width` and `height` from the file's header bytes without sharp (`getImageSize` → `probeImageSize`), for PNG, JPEG, WebP, GIF and SVG. An SVG with no `width`/`height` and no `viewBox` is refused with a clear message, in all four collections: Payload's probe refuses it anyway, with only "There was a problem while uploading the file", and a marquee image must have a size. `/admin` shows the original images scaled down instead of thumbnails. 0052 stands. Rejected: adding sharp back for `imageSizes` thumbnails (a native dependency for lists that are fast already).
- **A game's screenshot is in its own collection, `game-screenshots`** (2026-12-16). `Games` gets an `upload` field to it, required when a game is saved in `/admin`. The database column stays nullable only so the migration runs on databases that already hold games (dev and test.krkfgc.pl, whose data is disposable); such a game has no screenshot until it is edited, and the cutover reseed (issue 15) gives every game one. No placeholder image: the user considered one and chose a required screenshot instead. Rejected: `Games` as an upload collection (a game couldn't exist without a file, against 0034); one shared `media` collection (the library's kinds would stop being separate lists, against 0007).

- **The room's scoreboard logos** (2026-12-16). `roomSettings.logos` (hasMany, the logos the dashboard offers; issue 10 edits it) and `liveScoreboard.logo` (the one shown, part of the scoreboard draft and save). `createRoom` offers every logo in the library and shows the first by name, as it does for games. The dropdown has a **"No logo"** entry (the user's choice; the old app had none), and the overlay then draws nothing. Deleting a logo a room uses is blocked (L3), so a room never points at a missing logo. **Scope:** this issue builds the scoreboard logo only. The theme's images (main logo, marquee, box images) are theme fields that issue 10 builds with its form and `ThemeValues`; until then the break overlay keeps the bundled logo and the black marquee base.
- **Asset URLs carry `?v=` from `updatedAt`** (2026-12-16). `assetUrl(doc)` appends the item's `updatedAt` in milliseconds. Renaming an item changes it too, which costs one extra download. Caching stays as Payload sends it (no `Cache-Control`, no `ETag`): a long `immutable` cache would also hit `/admin`'s unversioned URLs. Rejected: a hash of the file (computed and stored on every upload); a new filename per upload (more code, and old files pile up).
- **Security headers come from Payload's `modifyResponseHeaders`** (2026-12-16). One shared helper sets `Content-Security-Policy: sandbox` and `X-Content-Type-Options: nosniff` on all four upload collections. Payload's own CSP covers SVGs only and has no `nosniff`. An integration test calls the file endpoint. `sandbox` doesn't affect images in `<img>` or CSS backgrounds. Rejected: `headers()` in `next.config.ts` (apart from the collections, and the int tests can't see it); Caddy (production only).
- **`findUsages` reads an explicit map** (2026-12-16). For each library collection, the room and theme fields that point at it (`roomSettings.logos`, `liveScoreboard.logo`, `roomSettings.games`, `liveScoreboard.game`; issue 10 adds the theme fields). A test walks the Payload config and fails when a relationship to a library collection is missing from the map. The `afterChange` hook uses the same map to find the rooms to notify. Rejected: deriving the map from the config at startup (harder to read and debug, for about six fields); Payload `join` fields (one field each, and admin columns members don't need).
- **Deleting a game screenshot a game uses is blocked** (2026-12-17). Like every other in-use library item (L3), so a game never quietly loses its required screenshot to the database's `ON DELETE SET NULL`. `findUsages(collection, id)` returns one list of users of any kind, `[{ collection, id, name }]` (for example `{ collection: 'games', id: 3, name: 'Tekken 8' }`), and the usages map gains `games.screenshot`. The module map is updated. Rejected: keeping `{ rooms, themes }` and leaving screenshots unguarded.
- **Offering isn't using** (2026-12-17, in review). Only a field that shows an item blocks its delete: a room's `liveScoreboard.game` and `liveScoreboard.logo`, a game's `screenshot`. A room's offer lists (`roomSettings.games`, `roomSettings.logos`) don't: `createRoom` offers every game and logo, so otherwise any item became undeletable once a room existed, and removing it meant editing every room. Deleting an offered item removes it from the lists (the database's `ON DELETE CASCADE` on `rooms_rels`), and those rooms' dashboards get a fresh snapshot. Each `USAGES` entry says `blocksDelete`; `findUsages(…, { blockingOnly: true })` lists only blocking users. `beforeDelete` remembers the offering rooms in `req.context` for `afterDelete`, because the cascade empties their lists before it runs. Rejected: blocking on offer lists too (the first version). Accepted: a save that picks the item between the check and the delete leaves the room showing nothing (`ON DELETE SET NULL`), as rare and harmless.
- **A library edit is sent from inside the save's transaction** (2026-12-17, while building). Payload's `afterChange` runs before the commit, so a snapshot read on another connection still shows the old values (a test caught it). The hook passes its `req` to `notifyRoomsChanged`, and the snapshot is read in the same transaction. If the commit then failed, overlays would show the unsaved value until the room's next update; only the commit runs after the hook, so the user accepted that, without a second, delayed notify as a safety net. Rejected: waiting for Payload to clear `req.transactionID` (relies on Payload internals); Next's `after()` (works only inside a Next request, not in tests or the Local API). Only rooms are notified: a game screenshot isn't in any snapshot yet. A failed live update is logged, not thrown (2026-12-17, in review): a hook's error would roll the edit back, and rooms notified before the failure would show a value that was never saved.
- **A new game reaches only rooms created after it** (2026-12-17, in review). `createRoom` copies the game list, so an existing room offers a new game only once customization (10) edits its list. The user decided that's enough: a new game doesn't have to appear in existing rooms right away, and the acceptance check was reworded to match.
- **Starting images come from a gitignored `seed/assets/` folder** (2026-12-16). `pnpm seed` uploads the logos, marquee images, box SVGs and game screenshots from it, so one command fills any database (dev, test.krkfgc.pl, the cutover). The folder is copied to the VPS like `seed-data.local.json`. Without it, the seed uses small placeholder images that can be committed. Rejected: uploading by hand in `/admin` (about 12 uploads, plus 7 screenshots, every time a database starts empty).
- **This issue seeds logos and game screenshots only** (2026-12-16, while building). Marquee and box images are first used in issue 10, so its seed adds them, where a test can show them in use. A missing file gets a gray stand-in generated in code (`src/seed/grayPng.ts`), so no placeholder image is committed.
- **The screenshot is checked on save, not marked `required`** (2026-12-16, while building). Payload's `required` makes the column NOT NULL, which the migration can't add to databases that already hold games. A `validate` function refuses a save without one, as `required` would.

## Survey (2026-12-16)

What exists: `Games` (name, short code, HUD layout with `logoTop`; no screenshot yet). The snapshot already has `logoTop`, `break.mainLogo` (null) and `break.marquee` (empty) waiting to be filled. Nothing else from this issue exists: no upload collections, no logo on rooms or the dashboard, no usage check, no headers. The production compose has no volume for uploaded files.

Eight design choices came out of the survey; all are in Decisions.

## Build order

Test first (step 4), one part at a time: collections, sizes and the 10 MB limit → headers → `assetUrl` → `findUsages` and the delete guard → live updates → the scoreboard logo on the dashboard and the overlay → seed images.
