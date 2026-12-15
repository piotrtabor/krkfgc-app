# 12 Visual parity and DINish

Status: todo
Covers: O8, O11, X1
Depends on: 07, 11

The overlays look like today's, on every device.

## What to build

- DINish (OFL), self-hosted, tuned in width and weight to match Bahnschrift. No Windows font is shipped (0044, `docs/research/bahnschrift-fallback.md`).
- Members' pages switch to DINish too, once it works here (issue 16 decided it; they use the system font until then).
- Replace the character-width table that shrinks long player names to fit (built for the temporary Arial in issue 01) with DINish's widths, at the tuned width and weight. Otherwise long names are sized for the wrong font.
- Fix any layout, color, position or animation differences found in the check below, except the fixed bugs and the removed music widget (0019).
- The break overlay's fonts look too big (noticed while reviewing 07, 2026-12-15); the side-by-side check will show by how much. Once its sizes are right, check the longest tip that fits the tips box in DINish and set the tip limit to it (`Tip` in `src/themes/texts.ts`, now 500 characters; with Arial at today's sizes about 320 fit).

## Acceptance checks

- [ ] X1, checked by eye, side by side with the old app showing the same state: 7 games × 2 themes on the scoreboard overlay, and the break overlay for each theme.
- [ ] The overlay looks the same on a PC without Bahnschrift installed.
- [ ] A long player name in DINish shrinks to fill its box, neither spilling out nor leaving a visible gap.
