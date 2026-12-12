/**
 * Arial's advance widths in em, measured in Chromium with canvas
 * `measureText`. Arial is the overlay's temporary font: issue 12 replaces
 * this table with DINish's widths (0044).
 */
// prettier-ignore
const ARIAL_WIDTHS: Record<string, number> = {
  ' ': 0.278, '!': 0.278, '"': 0.355, '#': 0.556, '$': 0.556, '%': 0.889, '&': 0.667, "'": 0.191,
  '(': 0.333, ')': 0.333, '*': 0.389, '+': 0.584, ',': 0.278, '-': 0.333, '.': 0.278, '/': 0.278,
  '0': 0.556, '1': 0.556, '2': 0.556, '3': 0.556, '4': 0.556, '5': 0.556, '6': 0.556, '7': 0.556,
  '8': 0.556, '9': 0.556, ':': 0.278, ';': 0.278, '<': 0.584, '=': 0.584, '>': 0.584, '?': 0.556,
  '@': 1.015, A: 0.667, B: 0.667, C: 0.722, D: 0.722, E: 0.667, F: 0.611, G: 0.778,
  H: 0.722, I: 0.278, J: 0.5, K: 0.667, L: 0.556, M: 0.833, N: 0.722, O: 0.778,
  P: 0.667, Q: 0.778, R: 0.722, S: 0.667, T: 0.611, U: 0.722, V: 0.667, W: 0.944,
  X: 0.667, Y: 0.667, Z: 0.611, '[': 0.278, '\\': 0.278, ']': 0.278, '^': 0.469, _: 0.556,
  '`': 0.333, a: 0.556, b: 0.556, c: 0.5, d: 0.556, e: 0.556, f: 0.278, g: 0.556,
  h: 0.556, i: 0.222, j: 0.222, k: 0.5, l: 0.222, m: 0.833, n: 0.556, o: 0.556,
  p: 0.556, q: 0.556, r: 0.333, s: 0.5, t: 0.278, u: 0.556, v: 0.5, w: 0.722,
  x: 0.5, y: 0.5, z: 0.5, '{': 0.334, '|': 0.26, '}': 0.334, '~': 0.584,
  ą: 0.556, ć: 0.5, ę: 0.556, ł: 0.222, ń: 0.556, ó: 0.556, ś: 0.5, ź: 0.5, ż: 0.5,
  Ą: 0.667, Ć: 0.722, Ę: 0.667, Ł: 0.556, Ń: 0.722, Ó: 0.778, Ś: 0.667, Ź: 0.611, Ż: 0.611,
}

// A character missing from the table (CJK, emoji) counts as a full em,
// wider than any letter above, so it makes the text shrink rather than spill.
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
  for (const char of text) em += ARIAL_WIDTHS[char] ?? UNKNOWN_WIDTH
  if (em === 0) return base
  return Math.max(min, Math.min(base, maxWidth / em))
}
