import { z } from 'zod'

import { relationId } from '@/lib/relationId'
import type { Room } from '@/payload-types'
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

/**
 * The page's draft: like the input, but the box images can be empty while a
 * member is still picking them; the save checks them (`ThemeValues`).
 */
export type CustomizationDraft = Omit<CustomizationInput, 'boxes' | 'resolution'> & {
  resolution: string
  boxes: {
    style: 'builtIn' | 'images'
    p1Image: number | null
    p2Image: number | null
    titleImage: number | null
  }
}

const idOrNull = (value: number | { id: number } | null | undefined) =>
  value == null ? null : relationId(value)

/** A room as the customize page starts editing it. */
export function customizationFromRoom(room: Room): CustomizationDraft {
  return {
    colors: { ...room.colors },
    overlayTexts: { ...room.overlayTexts },
    tips: (room.tips ?? []).map((tip) => tip.text),
    mainLogo: idOrNull(room.mainLogo),
    marquee: (room.marquee ?? []).map(relationId),
    boxes: {
      style: room.boxes.style,
      p1Image: idOrNull(room.boxes.p1Image),
      p2Image: idOrNull(room.boxes.p2Image),
      titleImage: idOrNull(room.boxes.titleImage),
    },
    resolution: room.roomSettings.resolution,
    games: (room.roomSettings.games ?? []).map(relationId),
    logos: (room.roomSettings.logos ?? []).map(relationId),
    titlePresets: (room.roomSettings.titlePresets ?? []).map((preset) => preset.text),
  }
}
