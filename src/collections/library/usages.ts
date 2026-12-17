import {
  APIError,
  type CollectionBeforeDeleteHook,
  type Payload,
  type PayloadRequest,
} from 'payload'

/** The collections a delete guard protects: what rooms, themes and games pick from (0007, 0034). */
export const LIBRARY_COLLECTIONS = [
  'games',
  'logos',
  'marquee-images',
  'box-images',
  'game-screenshots',
] as const
export type LibraryCollection = (typeof LIBRARY_COLLECTIONS)[number]

type User = { collection: 'rooms' | 'themes' | 'games'; field: string }

/**
 * For each library collection, the fields that point at it. Written out
 * rather than derived from the config, so it reads at a glance; a test fails
 * when a field is missing (issue 09, Decisions).
 */
export const USAGES: Record<LibraryCollection, User[]> = {
  games: [
    { collection: 'rooms', field: 'roomSettings.games' },
    { collection: 'rooms', field: 'liveScoreboard.game' },
  ],
  logos: [],
  'marquee-images': [],
  'box-images': [],
  'game-screenshots': [{ collection: 'games', field: 'screenshot' }],
}

export type Usage = { collection: User['collection']; id: number; name: string }

/**
 * Everything that uses a library item, each user once however many of its
 * fields point at the item (L3). One list of any kind, so a game guards its
 * screenshot as a room guards its game (issue 09, Decisions).
 */
export async function findUsages(
  payload: Payload,
  collection: LibraryCollection,
  id: number | string,
  req?: PayloadRequest,
): Promise<Usage[]> {
  const usages: Usage[] = []
  const userCollections = new Set(USAGES[collection].map((user) => user.collection))
  for (const userCollection of userCollections) {
    const users = USAGES[collection].filter((user) => user.collection === userCollection)
    const { docs } = await payload.find({
      collection: userCollection,
      // `in` matches both a single relationship and one entry of a hasMany.
      where: { or: users.map(({ field }) => ({ [field]: { in: [id] } })) },
      select: { name: true },
      depth: 0,
      pagination: false,
      overrideAccess: true,
      req,
    })
    for (const doc of docs) usages.push({ collection: userCollection, id: doc.id, name: doc.name })
  }
  return usages
}

const LABELS: Record<User['collection'], string> = { rooms: 'room', themes: 'theme', games: 'game' }

/**
 * Refuses to delete a library item in use, naming its users (L3, 0007), so a
 * room, theme or game never points at a missing item. A 409: the request is
 * fine, the item's state is what stops it.
 */
export const refuseDeleteInUse =
  (collection: LibraryCollection): CollectionBeforeDeleteHook =>
  async ({ req, id }) => {
    const usages = await findUsages(req.payload, collection, id, req)
    if (usages.length === 0) return
    const names = usages.map((usage) => `${LABELS[usage.collection]} "${usage.name}"`).join(', ')
    throw new APIError(`Can't delete: used by ${names}. Remove it there first.`, 409, null, true)
  }
