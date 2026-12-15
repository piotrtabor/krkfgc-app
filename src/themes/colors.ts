import { z } from 'zod'

/**
 * A color is only ever a strict 6-digit hex value, so a theme can never
 * smuggle CSS or markup into the overlay (0021).
 */
export const HexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex color like #1e75bb')

/**
 * The colors that draw the built-in scoreboard boxes (0021, 0022), the
 * overlay text color, and the gradient over the break overlay's marquee.
 * "Center" is the side of a player box that faces the middle of the screen;
 * "edge" faces the screen's edge.
 */
export const ThemeColors = z.object({
  boxFillCenter: HexColor,
  boxFillMiddle: HexColor,
  boxFillEdge: HexColor,
  boxFrameCenter: HexColor,
  boxFrameMiddle: HexColor,
  boxFrameEdge: HexColor,
  titleBoxTop: HexColor,
  titleBoxBottom: HexColor,
  text: HexColor,
  breakGradientTop: HexColor,
  breakGradientBottom: HexColor,
})
export type ThemeColors = z.infer<typeof ThemeColors>

export const themeColorKeys = Object.keys(ThemeColors.shape) as (keyof ThemeColors)[]
