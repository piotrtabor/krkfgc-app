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

## Decisions

- **The font loads with `next/font/local`**, as in the old app: Next hashes the file's URL, writes the `@font-face` and preloads it in `<head>`, so an overlay opening on stream doesn't flash a fallback font first. `font-stretch: 75% 125%` goes in its `declarations`, or Chrome ignores the width axis.
- **The width table is measured in Chromium** by a Playwright script that loads the committed WOFF2 at the tuned weight and stretch and prints the table; rerun it after any change to either. Reading the font's `hmtx` and `HVAR` in Node was rejected: a new dependency, and axis math by hand that nothing checks. An e2e test checks that a long name fills its box, so a stale table fails.
- **Members' pages use DINish at the overlay's width** (`font-stretch` on `<body>`, about 119%) **and shadcn's own weights** (the user's choice). Fully tuned weights (400→575 in every shadcn class) were rejected as too much CSS for a control panel; if text looks too light, raising the weight is a follow-up. The dashboard's preview takes the overlay's own font settings either way.
- **The side-by-side check runs from a throwaway screenshot script** (outside the repo: it only works while the old app exists). It puts the old and new overlays in the same state and writes old, new and a difference image per case; the numbers are tuned from those, then the user checks the final set by eye and once in OBS. Setting both dashboards by hand is the fallback.
