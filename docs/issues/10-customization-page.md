# 10 Customization page

Status: todo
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

- [ ] Saving a new gradient changes an open break overlay without a reload.
- [ ] A color like `red; background:url(x)` is refused; only strict hex passes.
- [ ] Switching to box images changes the scoreboard overlay.
- [ ] Integration test: a scoreboard save and a customization save racing on the same room both survive (0035).
- [ ] A 720 px marquee image in a 1080p room shows the warning here and the badge on `/rooms`.

## Decisions

- **The room keeps its box image picks while it uses built-in boxes** (2026-12-18). `boxes: { style: 'builtIn' | 'images', p1Image, p2Image, titleImage }`, one field list on Themes and Rooms; `ThemeValues` requires the three images only for `images` (a zod discriminated union). Switching back to images is one click, as the 8 colors stay while images are used. Each image slot on the customize page has a × that clears it, so a member can free an image for deletion in `/admin` (a kept image blocks its delete, and the 409 names the room). Rejected: clearing the picks on a switch to built-in (switching back means picking three again), and deleting library images from the customize page (library deletes stay in `/admin`, 0024).

- **Missing images: optional main logo, one marquee image at Save, no backfill** (2026-12-18). The main logo is optional; empty means the bundled KRK FGC logo, as before. `ThemeValues` requires at least one marquee image when the customize page is saved (C1), but the database allows none, so existing rooms stay valid and keep the black marquee base until someone saves their customization. No count rule beyond one: the overlay repeats the set to fill the width (0022). The migration adds empty columns only: an upload's id differs per database, so SQL can't pick it. The seed gives the themes marquee images (from `seed/assets/` or gray stand-ins), which `createRoom` copies. Existing rooms are disposable until the cutover reseed (15). Rejected: a required main logo (existing rows would need a value the migration can't know).

- **A save can't drop the game on the scoreboard from the offered games** (2026-12-18, the user's call). `saveCustomization` refuses it with "<game> is on the scoreboard now. Switch the game on the dashboard first.", and refuses an empty list. Unlike the logo (which switches to "No logo", issue 09), switching the game would move the boxes to another HUD layout on a live stream. Rejected: switching to the oldest offered game. Also considered: an admin-only "event on" switch that locks every removal; deferred with its estimate in `docs/deferred.md`.

## Choices proposed, waiting for the user (2026-12-18)

Prepared while the user was away. Each needs a yes or another option before it moves to `## Decisions`. Nothing is built yet.

1. Decided: see `## Decisions`.

2. Decided: see `## Decisions`.

3. Decided: see `## Decisions`.

4. **Resolution.** **Recommended:** a select of four 16:9 presets: 1280×720, 1920×1080 (default), 2560×1440, 3840×2160. Stored as the height (720/1080/1440/2160); the width follows from 16:9 (0018). A migration backfills 1080. Rejected: free width and height (0018 allows 16:9 only, and odd sizes only make typos).

5. **Draft, Save and two members editing at once.** **Recommended:** one draft for the whole page and one Save button, which calls one command, `saveCustomization`. The command writes the theme copy and `roomSettings` in one update; the live groups are untouched, so it never clashes with a dashboard save (0035). The form is plain React state parsed by `ThemeValues`, with no form library, and DRAFT! shows while it differs from the save, as on the dashboard. The page has no feed: it loads once. A **stale check** guards against silently undoing someone's work: the save sends the `customization.savedAt` it started from, and if someone saved since, it is refused with "X saved this page at 14:05" plus an **Overwrite** button. A customization edit is long, rare and done outside the live flow, so losing it silently is worse than on the dashboard. That's about 10 lines and a `customization.savedBy/savedAt` group. Rejected: last save wins (0009's rule for live state) and a live feed on the page (much more code for a page one person uses at a time).

6. **How the overlay sizes the box images.** **Recommended:** each image fills exactly the frame of the built-in box it replaces (P1/P2 496.6×49, title 357×30). Names, scores and the title sit where they do today, so the image must match the frame. The picker's hint gives those sizes; an image with another aspect ratio stretches. Rejected: drawing the image at its own size (text would drift off the art) and `contain` (gaps around the box).

Also found, with no real fork: the image pickers on the page (thumbnails, add from a dropdown, up/down/remove; the same list widget for tips and title presets), a "Customize" link on the rooms list and the dashboard, and one pure `shortMarqueeImages(marquee, height)` function behind both the warning and the `/rooms` badge (the rooms list query goes to depth 1 for it).
