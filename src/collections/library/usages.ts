import type { Payload, PayloadRequest } from 'payload'

/** The collections a delete guard protects: what rooms, themes and games pick from (0007, 0034). */
export const LIBRARY_COLLECTIONS = [
  'games',
  'logos',
  'marquee-images',
  'box-images',
  'game-screenshots',
] as const
export type LibraryCollection = (typeof LIBRARY_COLLECTIONS)[number]

/**
 * A field pointing at a library item. `blocksDelete` is false for a room's
 * offer list: offering isn't using, and deleting the item removes it from
 * every list (the database's ON DELETE CASCADE; issue 09, Decisions).
 */
type User = { collection: 'rooms' | 'themes' | 'games'; field: string; blocksDelete: boolean }

/**
 * For each library collection, the fields that point at it. Written out
 * rather than derived from the config, so it reads at a glance; a test fails
 * when a field is missing (issue 09, Decisions).
 */
export const USAGES: Record<LibraryCollection, User[]> = {
  games: [
    { collection: 'rooms', field: 'roomSettings.games', blocksDelete: false },
    { collection: 'rooms', field: 'liveScoreboard.game', blocksDelete: true },
  ],
  logos: [
    { collection: 'rooms', field: 'roomSettings.logos', blocksDelete: false },
    { collection: 'rooms', field: 'liveScoreboard.logo', blocksDelete: true },
    { collection: 'rooms', field: 'mainLogo', blocksDelete: true },
    { collection: 'themes', field: 'mainLogo', blocksDelete: true },
  ],
  'marquee-images': [
    { collection: 'rooms', field: 'marquee', blocksDelete: true },
    { collection: 'themes', field: 'marquee', blocksDelete: true },
  ],
  // Kept picks block too, while the boxes are built in (issue 10, Decisions).
  'box-images': [
    { collection: 'rooms', field: 'boxes.p1Image', blocksDelete: true },
    { collection: 'themes', field: 'boxes.p1Image', blocksDelete: true },
    { collection: 'rooms', field: 'boxes.p2Image', blocksDelete: true },
    { collection: 'themes', field: 'boxes.p2Image', blocksDelete: true },
    { collection: 'rooms', field: 'boxes.titleImage', blocksDelete: true },
    { collection: 'themes', field: 'boxes.titleImage', blocksDelete: true },
  ],
  'game-screenshots': [{ collection: 'games', field: 'screenshot', blocksDelete: true }],
}

export type Usage = { collection: User['collection']; id: number; name: string }

/**
 * Everything that points at a library item, each user once however many of
 * its fields point at it (L3). One list of any kind, so a game guards its
 * screenshot as a room guards its game (issue 09, Decisions). With
 * `blockingOnly`, only the users whose fields block a delete.
 */
export async function findUsages(
  payload: Payload,
  collection: LibraryCollection,
  id: number | string,
  { req, blockingOnly = false }: { req?: PayloadRequest; blockingOnly?: boolean } = {},
): Promise<Usage[]> {
  const usages: Usage[] = []
  const fields = USAGES[collection].filter((user) => user.blocksDelete || !blockingOnly)
  const userCollections = new Set(fields.map((user) => user.collection))
  for (const userCollection of userCollections) {
    const users = fields.filter((user) => user.collection === userCollection)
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
