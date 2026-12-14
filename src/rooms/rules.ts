import { z } from 'zod'

/**
 * A room's slug goes into overlay URLs that people type into OBS, so it is
 * short, lowercase and readable, e.g. `stacja-1` (0006). It never changes.
 */
export const RoomSlug = z
  .string()
  .trim()
  .min(3, 'The slug needs at least 3 characters')
  .max(40, 'The slug is at most 40 characters')
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    'Use lowercase letters, digits and single hyphens, e.g. stacja-1',
  )

export const RoomName = z
  .string()
  .trim()
  .min(1, 'The room needs a name')
  .max(60, 'The name is at most 60 characters')

export const CreateRoomInput = z.object({
  name: RoomName,
  slug: RoomSlug,
  themeName: z.string().trim().min(1).optional(),
})
export type CreateRoomInput = z.infer<typeof CreateRoomInput>

/** The theme a new room starts from when none is picked (R4). */
export const DEFAULT_THEME_NAME = 'bijatyki'

/**
 * The title presets a new room offers until customization edits them (10).
 * The old app's list.
 */
export const DEFAULT_TITLE_PRESETS = [
  'KRK FGC Exhibitions',
  'KRK FGC SF6 Swiss',
  'KRK FGC UNI2 Swiss',
  'KRK FGC T8 Swiss',
  'KRK FGC GGAC+R Swiss',
  'KRK FGC BBCF Swiss',
  'KRK FGC GBVSR Swiss',
] as const
