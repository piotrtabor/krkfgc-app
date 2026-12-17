import { beforeAll, expect, it, vi } from 'vitest'

import { getPayloadClient } from '@/lib/payload'
import { createRoom } from '@/rooms/commands'
import { readSeedData, seed } from '@/seed/seed'

import { createGame, createMember, rest, uniqueSlug } from './helpers'

// A live update that fails inside a library hook: the calls with `req` (from
// the hooks) throw, the commands' own calls work as usual. Our module, not
// Payload's (0039).
vi.mock('@/realtime/broadcast', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/realtime/broadcast')>()
  return {
    ...original,
    notifyRoomsChanged: async (...args: Parameters<typeof original.notifyRoomsChanged>) => {
      if (args[1]?.req) throw new Error('The live update failed')
      return original.notifyRoomsChanged(...args)
    },
  }
})

let token: string
let actor: Awaited<ReturnType<typeof createMember>>['actor']

beforeAll(async () => {
  const payload = await getPayloadClient()
  await seed(payload, readSeedData().data)
  ;({ token, actor } = await createMember())
})

/** A game a new room offers, so its edits and delete notify that room. */
async function offeredGame() {
  const game = await createGame(token)
  const slug = uniqueSlug()
  expect(await createRoom(actor, { name: `Room ${slug}`, slug })).toMatchObject({ ok: true })
  return game
}

it('a failed live update still saves the edit (L4)', async () => {
  const game = await offeredGame()

  const response = await rest('PATCH', `/games/${game.id}`, { token, body: { name: 'Renamed' } })

  expect(response.status).toBe(200)
  const payload = await getPayloadClient()
  expect((await payload.findByID({ collection: 'games', id: game.id })).name).toBe('Renamed')
})

it('a failed live update still deletes the item (L3)', async () => {
  const game = await offeredGame()

  const response = await rest('DELETE', `/games/${game.id}`, { token })

  expect(response.status).toBe(200)
  const payload = await getPayloadClient()
  expect(await payload.count({ collection: 'games', where: { id: { equals: game.id } } })).toEqual({
    totalDocs: 0,
  })
})
