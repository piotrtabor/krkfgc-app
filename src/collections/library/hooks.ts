import { APIError, type CollectionAfterChangeHook, type CollectionBeforeDeleteHook } from 'payload'

import { notifyRoomsChanged } from '@/realtime/broadcast'

import { type LibraryCollection, type Usage, findUsages } from './usages'

// Apart from `usages.ts`: these reach the feeds, whose imports lead back to
// the Payload config, and the map must load without them.

const LABELS: Record<Usage['collection'], string> = {
  rooms: 'room',
  themes: 'theme',
  games: 'game',
}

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

/**
 * Sends a fresh snapshot to the rooms that use an edited library item, so an
 * open overlay shows the change without a reload (L4, 0007).
 */
export const notifyUsersOnChange =
  (collection: LibraryCollection): CollectionAfterChangeHook =>
  async ({ req, doc }) => {
    const rooms = (await findUsages(req.payload, collection, doc.id, req)).filter(
      (usage) => usage.collection === 'rooms',
    )
    if (rooms.length === 0) return doc
    const slugs = (
      await req.payload.find({
        collection: 'rooms',
        where: { id: { in: rooms.map((room) => room.id) } },
        select: { slug: true },
        pagination: false,
        req,
      })
    ).docs.map((room) => room.slug)
    await notifyRoomsChanged(slugs, { req })
    return doc
  }
