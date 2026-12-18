import type { ArrayField, Field, GroupField } from 'payload'
import type { z } from 'zod'

import { HexColor, themeColorKeys } from './colors'
import { DEFAULT_OVERLAY_TEXTS, OverlayTexts, overlayTextKeys, Tip } from './texts'

/** A Payload `validate` from a zod schema: true, or the schema's first message. */
const validateWith = (schema: z.ZodType) => (value: string | null | undefined) => {
  const result = schema.safeParse(value)
  return result.success || result.error.issues[0].message
}

export const COLOR_LABELS: Record<(typeof themeColorKeys)[number], string> = {
  boxFillCenter: 'Box fill (center side)',
  boxFillMiddle: 'Box fill (middle)',
  boxFillEdge: 'Box fill (edge side)',
  boxFrameCenter: 'Box frame (center side)',
  boxFrameMiddle: 'Box frame (middle)',
  boxFrameEdge: 'Box frame (edge side)',
  titleBoxTop: 'Title box (top)',
  titleBoxBottom: 'Title box (bottom)',
  text: 'Text',
  breakGradientTop: 'Break gradient (top)',
  breakGradientBottom: 'Break gradient (bottom)',
}

/**
 * The `colors` group, used by both Themes and the theme copy on each Room
 * (0022), so the two can never drift apart.
 */
export const colorsField: GroupField = {
  name: 'colors',
  type: 'group',
  fields: themeColorKeys.map((key) => ({
    name: key,
    label: COLOR_LABELS[key],
    type: 'text' as const,
    required: true,
    validate: validateWith(HexColor),
  })),
}

export const TEXT_LABELS: Record<(typeof overlayTextKeys)[number], string> = {
  defaultMessage: 'Default break message',
  timerPrefix: 'Timer prefix',
  tipsHeading: 'Tips heading',
  footer: 'Footer',
}

/** The theme's overlay texts (0017), on Themes and on each Room's copy. */
export const overlayTextsField: GroupField = {
  name: 'overlayTexts',
  type: 'group',
  fields: overlayTextKeys.map((key) => ({
    name: key,
    label: TEXT_LABELS[key],
    type: 'text' as const,
    required: true,
    defaultValue: DEFAULT_OVERLAY_TEXTS[key],
    validate: validateWith(OverlayTexts.shape[key]),
  })),
}

/** The tips that rotate on the break overlay, on Themes and on each Room's copy. */
export const tipsField: ArrayField = {
  name: 'tips',
  type: 'array',
  fields: [
    {
      name: 'text',
      type: 'textarea',
      required: true,
      validate: validateWith(Tip),
    },
  ],
}

/** The scoreboard box styles, for `/admin` and the customize page. */
export const BOX_STYLE_OPTIONS = [
  { label: 'Built-in boxes in the theme colors', value: 'builtIn' },
  { label: 'Box images', value: 'images' },
] as const

/**
 * The theme's images (0022), on Themes and on each Room's copy. Optional in
 * the database, so a room without them stays valid; `ThemeValues` requires a
 * marquee image when the customize page saves (issue 10, Decisions).
 */
export const imageFields: Field[] = [
  // Empty: the break overlay draws the bundled KRK FGC logo.
  { name: 'mainLogo', type: 'upload', relationTo: 'logos' },
  // In order: the break overlay scrolls them left to right.
  { name: 'marquee', type: 'upload', relationTo: 'marquee-images', hasMany: true },
  {
    name: 'boxes',
    type: 'group',
    fields: [
      {
        name: 'style',
        type: 'select',
        required: true,
        defaultValue: 'builtIn',
        options: [...BOX_STYLE_OPTIONS],
      },
      // Kept while the style is built in (issue 10, Decisions).
      { name: 'p1Image', label: 'P1 box image', type: 'upload', relationTo: 'box-images' },
      { name: 'p2Image', label: 'P2 box image', type: 'upload', relationTo: 'box-images' },
      { name: 'titleImage', label: 'Title box image', type: 'upload', relationTo: 'box-images' },
    ],
  },
]
