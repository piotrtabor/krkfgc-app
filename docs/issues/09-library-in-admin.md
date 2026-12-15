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

## Survey (2026-12-16)

What exists: `Games` (name, short code, HUD layout with `logoTop`; no screenshot yet). The snapshot already has `logoTop`, `break.mainLogo` (null) and `break.marquee` (empty) waiting to be filled. Nothing else from this issue exists: no upload collections, no logo on rooms or the dashboard, no usage check, no headers. The production compose has no volume for uploaded files.

Design choices to take one at a time (step 3 of `/slice`). Each answer moves to `## Decisions` and leaves this list.

1. **Where uploaded files live.** On disk in a Docker volume (Payload's default) or in object storage / Postgres. Recommendation to explain: a named volume, backed up with the database (issue 13).
2. **Image width and height without sharp (0052).** The marquee needs them. First check what Payload 3.95 records without sharp; then either add sharp back or read the size in a hook. Also: does the library want thumbnails?
3. **How the dashboard screenshot is stored.** An upload field on `Games` pointing to its own small upload collection, or a shared one. Existing games have none, so the required field needs a migration plan (seed fills it; dev rows backfilled).
4. **The room's logos.** Shape of `roomSettings.logos` (which logos the dashboard offers) and `liveScoreboard.logo`, what `createRoom` fills in, and whether "no logo" is allowed.
5. **Content version in asset URLs.** `?v=<updatedAt>` or a hash of the file, or a new filename per upload.
6. **Where the security headers are added.** Payload's upload response, Next config, or Caddy. Must be covered by an integration test.
7. **`findUsages`.** One explicit map of which room and theme fields point at each collection, or something derived from the Payload config. The same map feeds the `afterChange` hook.
8. **Starting images (product choice).** A gitignored seed folder next to `seed-data.local.json`, or one upload in `/admin` after the cutover.

Then: build test first (step 4), slice by slice: collections and limits → headers → asset URLs → usages and delete guard → live updates → logo on dashboard and overlay.
