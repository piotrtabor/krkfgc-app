import type { ArrayField, GroupField } from 'payload'

import { HexColor, themeColorKeys } from './colors'
import { DEFAULT_OVERLAY_TEXTS, OverlayTexts, overlayTextKeys, Tip } from './texts'

const labels: Record<(typeof themeColorKeys)[number], string> = {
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
    label: labels[key],
    type: 'text' as const,
    required: true,
    validate: (value: string | null | undefined) => {
      const result = HexColor.safeParse(value)
      return result.success || result.error.issues[0].message
    },
  })),
}

const textLabels: Record<(typeof overlayTextKeys)[number], string> = {
  defaultMessage: 'Default break message',
  timerPrefix: 'Line above the timer',
  tipsHeading: 'Tips heading',
  footer: 'Footer',
}

/** The theme's overlay texts (0017), on Themes and on each Room's copy. */
export const overlayTextsField: GroupField = {
  name: 'overlayTexts',
  type: 'group',
  fields: overlayTextKeys.map((key) => ({
    name: key,
    label: textLabels[key],
    type: 'text' as const,
    required: true,
    defaultValue: DEFAULT_OVERLAY_TEXTS[key],
    validate: (value: string | null | undefined) => {
      const result = OverlayTexts.shape[key].safeParse(value)
      return result.success || result.error.issues[0].message
    },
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
      validate: (value: string | null | undefined) => {
        const result = Tip.safeParse(value)
        return result.success || result.error.issues[0].message
      },
    },
  ],
}
