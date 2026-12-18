import { z } from 'zod'

import { ThemeValues } from '@/themes/values'

import { Resolution } from './resolution'

const Id = z.number().int().positive()
const TitlePreset = z
  .string()
  .trim()
  .min(1, 'A title preset cannot be empty')
  .max(64, 'A title is at most 64 characters')

/**
 * What the customize page saves: the room's theme copy and its room-only
 * settings (0008). Which game is shown is checked against the room in
 * `saveCustomization`, since only the room knows it.
 */
export const CustomizationInput = ThemeValues.extend({
  resolution: Resolution,
  games: z.array(Id).min(1, 'Offer at least one game'),
  logos: z.array(Id),
  titlePresets: z.array(TitlePreset),
})
export type CustomizationInput = z.infer<typeof CustomizationInput>
