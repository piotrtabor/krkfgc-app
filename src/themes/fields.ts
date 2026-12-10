import type { GroupField } from 'payload'

import { HexColour, themeColourKeys } from './colours'

const labels: Record<(typeof themeColourKeys)[number], string> = {
  boxFillCentre: 'Box fill (centre side)',
  boxFillMiddle: 'Box fill (middle)',
  boxFillEdge: 'Box fill (edge side)',
  boxFrameCentre: 'Box frame (centre side)',
  boxFrameMiddle: 'Box frame (middle)',
  boxFrameEdge: 'Box frame (edge side)',
  titleBoxTop: 'Title box (top)',
  titleBoxBottom: 'Title box (bottom)',
  text: 'Text',
}

/**
 * The `colours` group, used by both Themes and the theme copy on each Room
 * (0022), so the two can never drift apart.
 */
export const coloursField: GroupField = {
  name: 'colours',
  type: 'group',
  fields: themeColourKeys.map((key) => ({
    name: key,
    label: labels[key],
    type: 'text' as const,
    required: true,
    validate: (value: string | null | undefined) => {
      const result = HexColour.safeParse(value)
      return result.success || result.error.issues[0].message
    },
  })),
}
