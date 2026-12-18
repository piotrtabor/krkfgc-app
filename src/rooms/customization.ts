import { z } from 'zod'

import { RecordId as Id, relationId } from '@/lib/relationId'
import type { Room } from '@/payload-types'
import { ThemeName, themeValuesFromDoc, ThemeValues } from '@/themes/values'

import { Resolution } from './resolution'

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
  // The theme the room is based on (issue 11, Decisions).
  themeName: ThemeName,
  resolution: Resolution,
  games: z.array(Id).min(1, 'Offer at least one game'),
  logos: z.array(Id),
  titlePresets: z.array(TitlePreset),
})
export type CustomizationInput = z.infer<typeof CustomizationInput>

/**
 * The page's draft: like the input, but the box images can be empty while a
 * member is still picking them; the save checks them (`ThemeValues`).
 */
export type CustomizationDraft = Omit<CustomizationInput, 'boxes'> & {
  boxes: {
    style: 'builtIn' | 'images'
    p1Image: number | null
    p2Image: number | null
    titleImage: number | null
  }
}

/** A room as the customize page starts editing it. */
export function customizationFromRoom(room: Room): CustomizationDraft {
  return {
    ...themeValuesFromDoc(room),
    themeName: room.themeName,
    resolution: room.roomSettings.resolution,
    games: (room.roomSettings.games ?? []).map(relationId),
    logos: (room.roomSettings.logos ?? []).map(relationId),
    titlePresets: (room.roomSettings.titlePresets ?? []).map((preset) => preset.text),
  }
}
