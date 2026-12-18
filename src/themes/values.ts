import { z } from 'zod'

import { RecordId as Id, relationId, relationIdOrNull } from '@/lib/relationId'
import type { Theme } from '@/payload-types'

import { ThemeColors } from './colors'
import { OverlayTexts, Tip } from './texts'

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
 * A theme's look (0022), the same on a theme and on a room's copy. Images
 * are library ids.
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

/** The theme fields as Payload stores them, on Themes and on each Room's copy. */
export type ThemeDoc = Pick<
  Theme,
  'colors' | 'overlayTexts' | 'tips' | 'mainLogo' | 'marquee' | 'boxes'
>

/**
 * A theme or room copy in `ThemeValues` shape, not yet checked: images as
 * ids, tips as strings. Box picks can be empty while the boxes are built
 * in, or on data made outside the customize page.
 */
export function themeValuesFromDoc(doc: ThemeDoc) {
  return {
    colors: { ...doc.colors },
    overlayTexts: { ...doc.overlayTexts },
    tips: (doc.tips ?? []).map((tip) => tip.text),
    mainLogo: relationIdOrNull(doc.mainLogo),
    marquee: (doc.marquee ?? []).map(relationId),
    boxes: {
      style: doc.boxes?.style ?? 'builtIn',
      p1Image: relationIdOrNull(doc.boxes?.p1Image),
      p2Image: relationIdOrNull(doc.boxes?.p2Image),
      titleImage: relationIdOrNull(doc.boxes?.titleImage),
    },
  }
}

/** A theme's name, as Save as theme and a room's "based on" label use it. */
export const ThemeName = z
  .string()
  .trim()
  .min(1, 'Name the theme')
  .max(64, 'A theme name is at most 64 characters')
