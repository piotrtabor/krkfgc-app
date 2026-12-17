import {
  APIError,
  type CollectionAfterChangeHook,
  type CollectionAfterDeleteHook,
  type CollectionBeforeDeleteHook,
  type CollectionConfig,
  type PayloadRequest,
} from 'payload'

import { notifyRoomsChanged } from '@/realtime/broadcast'

import { type LibraryCollection, type Usage, findUsages } from './usages'

// Apart from `usages.ts`: these reach the feeds, whose imports lead back to
// the Payload config, and the map must load without them.

const LABELS: Record<Usage['collection'], string> = {
  rooms: 'room',
  themes: 'theme',
  games: 'game',
}

/** The slugs of the rooms among these users. */
async function roomSlugs(req: PayloadRequest, usages: Usage[]): Promise<string[]> {
  const ids = usages.filter((usage) => usage.collection === 'rooms').map((usage) => usage.id)
  if (ids.length === 0) return []
  const { docs } = await req.payload.find({
    collection: 'rooms',
    where: { id: { in: ids } },
    select: { slug: true },
    pagination: false,
    overrideAccess: true,
    req,
  })
  return docs.map((room) => room.slug)
}

/**
 * Sends the rooms a fresh snapshot, from inside the save's transaction. A
 * failure is logged, not thrown: a hook's error would roll the member's
 * edit back, and the edit matters more than the live update, which the
 * room's next save or an overlay reload makes up for.
 */
async function notifyRooms(req: PayloadRequest, slugs: string[]) {
  if (slugs.length === 0) return
  try {
    await notifyRoomsChanged(slugs, { req })
  } catch (err) {
    req.payload.logger.error({ err, msg: 'A library change was saved, but its live update failed' })
  }
}

/** Where `beforeDelete` leaves the rooms that offered an item, for `afterDelete`. */
const offeredByKey = (collection: LibraryCollection, id: number | string) =>
  `offeredBy:${collection}:${id}`

/**
 * Refuses to delete a library item in use, naming its users (L3, 0007), so a
 * room, theme or game never points at a missing item. A 409: the request is
 * fine, the item's state is what stops it. An item rooms only offer is
 * deleted: the database removes it from their lists, so it remembers those
 * rooms, whose lists can't be found once the row is gone.
 */
const refuseDeleteInUse =
  (collection: LibraryCollection): CollectionBeforeDeleteHook =>
  async ({ req, id }) => {
    const inUse = await findUsages(req.payload, collection, id, { req, blockingOnly: true })
    if (inUse.length > 0) {
      const names = inUse.map((usage) => `${LABELS[usage.collection]} "${usage.name}"`).join(', ')
      throw new APIError(`Can't delete: used by ${names}. Remove it there first.`, 409, null, true)
    }
    const slugs = await roomSlugs(req, await findUsages(req.payload, collection, id, { req }))
    // Read `req.context` only now: a Payload call given `req` may replace it,
    // and the hook's own `context` argument still points at the old object.
    req.context[offeredByKey(collection, id)] = slugs
  }

/** Sends the rooms that offered a deleted item a snapshot without it. */
const notifyOfferingRooms =
  (collection: LibraryCollection): CollectionAfterDeleteHook =>
  async ({ req, id }) => {
    const slugs = req.context[offeredByKey(collection, id)] as string[] | undefined
    await notifyRooms(req, slugs ?? [])
  }

/**
 * Sends a fresh snapshot to the rooms that use or offer an edited library
 * item, so an open overlay or dashboard shows the change without a reload
 * (L4, 0007).
 */
const notifyUsersOnChange =
  (collection: LibraryCollection): CollectionAfterChangeHook =>
  async ({ req, doc }) => {
    const slugs = await roomSlugs(req, await findUsages(req.payload, collection, doc.id, { req }))
    await notifyRooms(req, slugs)
    return doc
  }

/** The hooks every library collection gets: the delete guard and live updates. */
export const libraryHooks = (collection: LibraryCollection): CollectionConfig['hooks'] => ({
  beforeDelete: [refuseDeleteInUse(collection)],
  afterDelete: [notifyOfferingRooms(collection)],
  afterChange: [notifyUsersOnChange(collection)],
})
