import { z } from 'zod'

import { ThemeColors } from './colors'
import { OverlayTexts, Tip } from './texts'

const Id = z.number().int().positive()
const pick = (what: string) =>
  z
    .number({ error: `Pick ${what}` })
    .int()
    .positive()

/**
 * The scoreboard boxes: built-in shapes in the theme's colors, or three box
 * images (0021, 0022). The picks stay while the boxes are built in, so
 * switching back is one click (issue 10, Decisions).
 */
export const Boxes = z.discriminatedUnion('style', [
  z.object({
    style: z.literal('builtIn'),
    p1Image: Id.nullable(),
    p2Image: Id.nullable(),
    titleImage: Id.nullable(),
  }),
  z.object({
    style: z.literal('images'),
    p1Image: pick('a P1 box image'),
    p2Image: pick('a P2 box image'),
    titleImage: pick('a title box image'),
  }),
])
export type Boxes = z.infer<typeof Boxes>

/**
 * A theme's look (0022), as customization saves it into a room's copy and
 * issue 11 saves it into a theme. Images are library ids.
 */
export const ThemeValues = z.object({
  colors: ThemeColors,
  overlayTexts: OverlayTexts,
  tips: z.array(Tip),
  /** Null: the overlay draws the bundled KRK FGC logo (issue 10, Decisions). */
  mainLogo: Id.nullable(),
  // One is enough: the break overlay repeats the set to fill the width (0022).
  marquee: z.array(Id).min(1, 'Pick at least one marquee image'),
  boxes: Boxes,
})
export type ThemeValues = z.infer<typeof ThemeValues>
