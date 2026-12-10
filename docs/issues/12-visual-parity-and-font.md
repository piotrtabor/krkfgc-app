# 12 Visual parity and DINish

Status: todo
Covers: O8, O11, X1
Depends on: 07, 11

The overlays look like today's, on every device.

## What to build

- DINish (OFL), self-hosted, tuned in width and weight to match Bahnschrift. No Windows font is shipped (0044, `docs/research/bahnschrift-fallback.md`).
- Fix any layout, colour, position or animation differences found in the check below, except the fixed bugs and the removed music widget (0019).

## Acceptance checks

- [ ] X1, checked by eye, side by side with the old app showing the same state: 7 games × 2 themes on the scoreboard overlay, and the break overlay for each theme.
- [ ] The overlay looks the same on a PC without Bahnschrift installed.
