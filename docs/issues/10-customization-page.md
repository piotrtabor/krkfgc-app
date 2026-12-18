# 10 Customization page

Status: done
Covers: C1, C2, C3, C4, C7, O2, R3
Depends on: 09

A member changes a room's look and its dashboard options at `/rooms/{slug}/customize`.

## What to build

- Theme: the `ThemeValues` zod schema (strict hex colors; at least one marquee image; built-in boxes or three box images) (0021, 0022).
- The form edits the room's theme copy: break gradient (2 colors), text color, main logo, scoreboard boxes (built-in with 8 colors, or 3 box images), marquee images, tips, overlay texts (default break message, timer prefix, tips heading, footer) (0017).
- Room-only settings: resolution (16:9, default 1920×1080), and the games, title presets and scoreboard logos the dashboard offers (0008, 0018).
- Removing the shown logo from the offered logos switches the room's scoreboard to "No logo" in the same save (issue 09, Decisions). The shown game needs a rule too: it's required, so it can't be empty.
- Edits are a draft until Save; `saveCustomization` updates the overlays live.
- The scoreboard overlay draws either the built-in boxes in theme colors or the three box images.
- A warning, without blocking, when a marquee image is shorter than the room's resolution; the same warning as a badge on the rooms page (0018, 0029).

## Acceptance checks

- [x] Saving a new gradient changes an open break overlay without a reload.
- [x] A color like `red; background:url(x)` is refused; only strict hex passes.
- [x] Switching to box images changes the scoreboard overlay.
- [x] Integration test: a scoreboard save and a customization save racing on the same room both survive (0035).
- [x] A 720 px marquee image in a 1080p room shows the warning here and the badge on `/rooms`.

## Decisions

- **The room keeps its box image picks while it uses built-in boxes** (2026-12-18). `boxes: { style: 'builtIn' | 'images', p1Image, p2Image, titleImage }`, one field list on Themes and Rooms; `ThemeValues` requires the three images only for `images` (a zod discriminated union). Switching back to images is one click, as the 8 colors stay while images are used. Each image slot on the customize page has a × that clears it, so a member can free an image for deletion in `/admin` (a kept image blocks its delete, and the 409 names the room). Rejected: clearing the picks on a switch to built-in (switching back means picking three again), and deleting library images from the customize page (library deletes stay in `/admin`, 0024).

- **Missing images: optional main logo, one marquee image at Save, no backfill** (2026-12-18). The main logo is optional; empty means the bundled KRK FGC logo, as before. `ThemeValues` requires at least one marquee image when the customize page is saved (C1), but the database allows none, so existing rooms stay valid and keep the black marquee base until someone saves their customization. No count rule beyond one: the overlay repeats the set to fill the width (0022). The migration adds empty columns only: an upload's id differs per database, so SQL can't pick it. The seed gives the themes marquee images (from `seed/assets/` or gray stand-ins), which `createRoom` copies. Existing rooms are disposable until the cutover reseed (15). Rejected: a required main logo (existing rows would need a value the migration can't know).

- **A save can't drop the game on the scoreboard from the offered games** (2026-12-18, the user's call). `saveCustomization` refuses it with "<game> is on the scoreboard now. Switch the game on the dashboard first.", and refuses an empty list. Unlike the logo (which switches to "No logo", issue 09), switching the game would move the boxes to another HUD layout on a live stream. Rejected: switching to the oldest offered game. Also considered: an admin-only "event on" switch that locks every removal; deferred with its estimate in `docs/deferred.md`.

- **Resolution is a dropdown of four 16:9 presets** (2026-12-18). 1280×720, 1920×1080 (default), 2560×1440, 3840×2160, stored as the height in a `select` (`'720'` … `'2160'`); the width is height × 16/9 (0018). The migration sets existing rooms to 1080. It feeds the OBS hint (04), the too-short warning and the `/rooms` badge; the overlay itself scales to its window. Rejected: free width and height (0018 allows only 16:9, so free inputs only add typos).

- **One draft, one Save, last save wins** (2026-12-18). The page holds one draft in plain React state (no form library), checked by `ThemeValues` on Save; DRAFT! shows while it differs from the save. One `saveCustomization` writes the theme copy and `roomSettings` in one update, never the live groups, so it can't clash with a dashboard save (0035). No feed: the page loads once. Two members saving: the last save wins, as on the dashboard (0009), and the page shows "Last saved by {name} · {time ago}" from new `customizationSavedBy`/`At` fields. Rejected: a stale check with an Overwrite button (0009 rejected it for the dashboard, and `docs/deferred.md` keeps it for both pages), and a feed on the page (much more code for a page one person uses at a time).

- **Box images are drawn with `contain` in the built-in box's frame** (2026-12-18). Each image is centered in the frame of the box it replaces (P1/P2 496.6×49, title 357×30), so names, scores and the title stay where they are. The box image picker states those sizes. P2 has its own image (O2). Rejected: `fill` (an SVG keeps its shape in an `<img>` anyway, so only PNGs would stretch: two behaviors for one setting), and the image's own size (text would drift off the art).

- **A room set to box images that lacks one of the three draws all built-in boxes** (2026-12-18, found in review). The save requires all three, and a kept pick blocks its delete (L3), so this only happens to data made outside the customize page. `boxImages` in the snapshot then sends `boxes: null`, and the overlay draws the built-in boxes in the theme colors: a half-image scoreboard would look broken on stream.

## Build notes

Found in the survey, with no real fork: the image pickers on the page (thumbnails, add from a dropdown, up/down/remove; the same list widget for tips and title presets), a "Customize" link on the rooms list and the dashboard, and one pure `shortMarqueeImages(marquee, height)` function behind both the warning and the `/rooms` badge (the rooms list query goes to depth 1 for it).
