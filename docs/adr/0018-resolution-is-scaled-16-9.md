# Overlays are designed at 1920×1080 and scaled to any 16:9 resolution

Each room has a resolution, 1920×1080 by default, and OBS is given the same size. Overlays are laid out on a fixed 1920×1080 canvas, and that canvas is scaled evenly to the room's resolution (720p, 1440p, 4K). Per-game positions stay aligned with the game's HUD, because games scale their HUD the same way.

When a marquee image is shorter than the room's height, customization **warns** but doesn't block: the image will be upscaled and look soft. Blocking would make changing a room's resolution depend on replacing images first.

## Considered Options

- **Other aspect ratios (ultrawide, vertical).** Deferred: each would need its own layout design, not just a setting.
- **Blocking customization when a marquee image is too short.** Rejected: see above.
