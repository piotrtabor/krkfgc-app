import { z } from 'zod'

import type { SeededTheme } from '@/themes/seeded'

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
export const DEFAULT_THEME_NAME: SeededTheme = 'bijatyki'

/** The title presets a new room offers: KRK FGC's event titles. */
export const DEFAULT_TITLE_PRESETS = [
  'KRK FGC Exhibitions',
  'KRK FGC SF6 Swiss',
  'KRK FGC UNI2 Swiss',
  'KRK FGC T8 Swiss',
  'KRK FGC GGAC+R Swiss',
  'KRK FGC BBCF Swiss',
  'KRK FGC GBVSR Swiss',
] as const

/**
 * Only the room's creator or an admin deletes a room; any member runs it
 * otherwise (0005). `createdBy` is null once the creator's account is gone,
 * which leaves the room to admins.
 */
export const canDeleteRoom = (
  actor: { userId: number; isAdmin: boolean },
  room: { createdBy: number | null },
) => actor.isAdmin || room.createdBy === actor.userId

/** Names an existing room, for the commands that act on one. */
export const RoomRef = z.object({ slug: RoomSlug })

/** Only the name: no input can carry a new slug (0006). */
export const RenameRoomInput = RoomRef.extend({ name: RoomName })
