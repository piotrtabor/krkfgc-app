import type { Field } from 'payload'

import type { Room } from '@/payload-types'
import { beforeAll, describe, expect, it } from 'vitest'

import { LIBRARY_COLLECTIONS, USAGES, findUsages } from '@/collections/library/usages'
import { getPayloadClient } from '@/lib/payload'
import { createRoom } from '@/rooms/commands'
import { readSeedData, seed } from '@/seed/seed'

import { createGame, createMember, rest, uniqueSlug, uploadImage } from './helpers'

let token: string
let actor: Awaited<ReturnType<typeof createMember>>['actor']

beforeAll(async () => {
  const payload = await getPayloadClient()
  await seed(payload, readSeedData().data)
  ;({ token, actor } = await createMember())
})

/** A room made after the game, so it offers it (createRoom offers every game). */
async function roomOffering() {
  const slug = uniqueSlug()
  const name = `Room ${slug}`
  expect(await createRoom(actor, { name, slug })).toMatchObject({ ok: true })
  const payload = await getPayloadClient()
  const room = (await payload.find({ collection: 'rooms', where: { slug: { equals: slug } } }))
    .docs[0]
  return room
}

/** Puts a game or logo on the room's scoreboard: what blocks a delete. */
async function show(room: Room, item: { game?: number; logo?: number | null }) {
  const payload = await getPayloadClient()
  await payload.update({
    collection: 'rooms',
    id: room.id,
    data: { liveScoreboard: { ...room.liveScoreboard, ...item } },
  })
}

/** What the room offers on its dashboard, as ids. */
async function offered(room: Room) {
  const payload = await getPayloadClient()
  const stored = await payload.findByID({ collection: 'rooms', id: room.id, depth: 0 })
  return { games: stored.roomSettings?.games, logos: stored.roomSettings?.logos }
}

describe('deleting a library item in use is refused (L3, 0007)', () => {
  it('a game a room shows: the message names the room, and the game stays', async () => {
    const game = await createGame(token)
    const room = await roomOffering()
    await show(room, { game: game.id })

    const response = await rest('DELETE', `/games/${game.id}`, { token })

    expect(response.status).toBe(409)
    expect(JSON.stringify(response.body.errors)).toContain(room.name)
    const payload = await getPayloadClient()
    expect(
      await payload.count({ collection: 'games', where: { id: { equals: game.id } } }),
    ).toEqual({ totalDocs: 1 })
  })

  it("a game's screenshot: the message names the game, and the screenshot stays", async () => {
    const screenshot = (await uploadImage('game-screenshots', token)).id
    const game = await createGame(token, { screenshot })

    const response = await rest('DELETE', `/game-screenshots/${screenshot}`, { token })

    expect(response.status).toBe(409)
    expect(JSON.stringify(response.body.errors)).toContain(game.name)
    const payload = await getPayloadClient()
    const stored = await payload.findByID({ collection: 'games', id: game.id, depth: 0 })
    expect(stored.screenshot).toBe(screenshot)
  })

  it('a logo a room shows: the message names the room, and the logo stays', async () => {
    const logo = await uploadImage('logos', token)
    const room = await roomOffering()
    await show(room, { logo: logo.id })

    const response = await rest('DELETE', `/logos/${logo.id}`, { token })

    expect(response.status).toBe(409)
    expect(JSON.stringify(response.body.errors)).toContain(room.name)
    expect((await offered(room)).logos).toContain(logo.id)
  })

  it("a game shown, deleted from /admin's list (bulk delete): it stays, and the message names the room", async () => {
    const game = await createGame(token)
    const room = await roomOffering()
    await show(room, { game: game.id })

    const response = await rest('DELETE', `/games?where[id][in][0]=${game.id}`, { token })

    expect(JSON.stringify(response.body.errors)).toContain(room.name)
    const payload = await getPayloadClient()
    expect(
      await payload.count({ collection: 'games', where: { id: { equals: game.id } } }),
    ).toEqual({ totalDocs: 1 })
  })

  it("a game a room only offers is deleted, and leaves the room's list", async () => {
    const game = await createGame(token)
    const room = await roomOffering()
    expect((await offered(room)).games).toContain(game.id)

    const response = await rest('DELETE', `/games/${game.id}`, { token })

    expect(response.status).toBe(200)
    expect((await offered(room)).games).not.toContain(game.id)
  })

  it("a logo a room only offers is deleted, and leaves the room's list", async () => {
    const logo = await uploadImage('logos', token)
    const room = await roomOffering()
    // Explicit, though createRoom starts on the oldest logo, never this new one.
    await show(room, { logo: null })
    expect((await offered(room)).logos).toContain(logo.id)

    const response = await rest('DELETE', `/logos/${logo.id}`, { token })

    expect(response.status).toBe(200)
    expect((await offered(room)).logos).not.toContain(logo.id)
  })

  it('an unused item is deleted', async () => {
    const screenshot = (await uploadImage('game-screenshots', token)).id

    const response = await rest('DELETE', `/game-screenshots/${screenshot}`, { token })

    expect(response.status).toBe(200)
  })
})

describe('findUsages', () => {
  it('lists each user once, whichever of its fields points at the item', async () => {
    const game = await createGame(token)
    const room = await roomOffering()
    const payload = await getPayloadClient()

    // The room both offers the game and shows it: two fields, one user.
    await payload.update({
      collection: 'rooms',
      id: room.id,
      data: { liveScoreboard: { ...room.liveScoreboard, game: game.id } },
    })

    expect(await findUsages(payload, 'games', game.id)).toEqual([
      { collection: 'rooms', id: room.id, name: room.name },
    ])
  })

  it('with blockingOnly, leaves out a room that only offers the item', async () => {
    const game = await createGame(token)
    const room = await roomOffering()
    const payload = await getPayloadClient()

    expect(await findUsages(payload, 'games', game.id)).toEqual([
      { collection: 'rooms', id: room.id, name: room.name },
    ])
    expect(await findUsages(payload, 'games', game.id, { blockingOnly: true })).toEqual([])
  })

  it('returns an empty list for an unused item', async () => {
    const payload = await getPayloadClient()
    expect(
      await findUsages(
        payload,
        'game-screenshots',
        (await uploadImage('game-screenshots', token)).id,
      ),
    ).toEqual([])
  })
})

/** Every relationship or upload field, as `collection` and dotted `field` path. */
function relationFields(collection: string, fields: Field[], prefix = '') {
  const found: { collection: string; field: string; relationTo: string[] }[] = []
  for (const field of fields) {
    const path = 'name' in field && field.name ? `${prefix}${field.name}` : prefix.slice(0, -1)
    if (field.type === 'relationship' || field.type === 'upload') {
      const relationTo = [field.relationTo].flat() as string[]
      found.push({ collection, field: path, relationTo })
    }
    if ('fields' in field) found.push(...relationFields(collection, field.fields, nested(field)))
    if (field.type === 'blocks') {
      for (const block of field.blocks) {
        found.push(...relationFields(collection, block.fields, nested(field)))
      }
    }
    if (field.type === 'tabs') {
      for (const tab of field.tabs) {
        const tabPrefix = 'name' in tab && tab.name ? `${prefix}${tab.name}.` : prefix
        found.push(...relationFields(collection, tab.fields, tabPrefix))
      }
    }
  }
  return found

  function nested(field: Field) {
    return 'name' in field && field.name ? `${prefix}${field.name}.` : prefix
  }
}

it('the usages map lists every field that points at a library collection', async () => {
  const payload = await getPayloadClient()
  const pointing = payload.config.collections
    // Payload's own collections (locks, preferences) point at everything and clean up after themselves.
    .filter((collection) => !collection.slug.startsWith('payload-'))
    .flatMap((collection) => relationFields(collection.slug, collection.fields))
    .flatMap(({ collection, field, relationTo }) =>
      relationTo
        .filter((target) => (LIBRARY_COLLECTIONS as readonly string[]).includes(target))
        .map((target) => `${target} ← ${collection}.${field}`),
    )

  const mapped = Object.entries(USAGES).flatMap(([target, users]) =>
    users.map(({ collection, field }) => `${target} ← ${collection}.${field}`),
  )

  expect(mapped.sort()).toEqual(pointing.sort())
})
