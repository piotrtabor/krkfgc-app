import { DINISH_WIDTHS } from './dinishWidths'

// A character missing from the table (CJK, emoji) counts as a full em,
// wider than any letter in the table, so it makes the text shrink rather than spill.
const UNKNOWN_WIDTH = 1

/**
 * The font size at which `text` fills `maxWidth` on one line, between `min`
 * and `base`. Computed from the width table rather than measured in the
 * page, so the server HTML already has the right size and nothing flashes
 * on stream before React loads. Text still too wide at `min` is cut off
 * with an ellipsis by the overlay's CSS.
 */
export function fitFontSize(
  text: string,
  { maxWidth, base, min }: { maxWidth: number; base: number; min: number },
): number {
  let em = 0
  for (const char of text) em += DINISH_WIDTHS[char] ?? UNKNOWN_WIDTH
  if (em === 0) return base
  return Math.max(min, Math.min(base, maxWidth / em))
}
