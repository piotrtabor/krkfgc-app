import type { CSSProperties } from 'react'

// DINish tuned to look like the old app's Bahnschrift (0044): about 8%
// narrower and lighter at the same weight, so it is stretched and set
// heavier. The width table in dinishWidths.ts is measured at these values: rerun
// `pnpm fonts:measure` after changing them.
export const FONT_STRETCH = '119%'
/** DINish's space is narrower than Bahnschrift's, by this much. */
export const WORD_SPACING = '0.08em'
/** Where the old app used Bahnschrift Regular (400). */
export const REGULAR_WEIGHT = 520
/** Where it used Bold (700), or asked for 800, which Bahnschrift draws as 700. */
export const BOLD_WEIGHT = 750

/** The overlay root's font; `--font-dinish` comes from the root layout. */
export const overlayFont: CSSProperties = {
  fontFamily: 'var(--font-dinish), sans-serif',
  fontStretch: FONT_STRETCH,
  fontWeight: REGULAR_WEIGHT,
  wordSpacing: WORD_SPACING,
}
