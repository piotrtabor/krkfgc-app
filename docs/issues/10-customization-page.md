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
