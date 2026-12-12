import type { GroupField } from 'payload'

import { HexColor, themeColorKeys } from './colors'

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
