import { z } from 'zod'

/**
 * A colour is only ever a strict 6-digit hex value, so a theme can never
 * smuggle CSS or markup into the overlay (0021).
 */
export const HexColour = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex colour like #1e75bb')

/**
 * The colours that draw the built-in scoreboard boxes (0021, 0022) plus the
 * overlay text colour. "Centre" is the side of a player box that faces the
 * middle of the screen; "edge" faces the screen's edge.
 */
export const ThemeColours = z.object({
  boxFillCentre: HexColour,
  boxFillMiddle: HexColour,
  boxFillEdge: HexColour,
  boxFrameCentre: HexColour,
  boxFrameMiddle: HexColour,
  boxFrameEdge: HexColour,
  titleBoxTop: HexColour,
  titleBoxBottom: HexColour,
  text: HexColour,
})
export type ThemeColours = z.infer<typeof ThemeColours>

export const themeColourKeys = Object.keys(ThemeColours.shape) as (keyof ThemeColours)[]
