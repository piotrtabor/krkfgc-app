import { beforeAll, expect, it, vi } from 'vitest'

import { getPayloadClient } from '@/lib/payload'
import { type FeedMessage, openRoomFeed } from '@/realtime/broadcast'
import { createRoom, saveScoreboard } from '@/rooms/commands'
import type { Snapshot } from '@/rooms/snapshot'
import { readSeedData, seed } from '@/seed/seed'

import { createMember, readEvents, uniqueSlug } from './helpers'

// A gate that can hold one snapshot read after it has read Postgres, to play
// a slow query. The read itself still goes through Payload (0039).
const gate = vi.hoisted(() => ({ slug: '', hold: null as Promise<void> | null }))

vi.mock('@/rooms/snapshot', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/rooms/snapshot')>()
  return {
    ...original,
    loadSnapshot: async (...args: Parameters<typeof original.loadSnapshot>) => {
      const snapshot = await original.loadSnapshot(...args)
      if (args[0] === gate.slug && gate.hold) {
        const hold = gate.hold
        gate.hold = null // only the first read is slow
        await hold
      }
      return snapshot
    },
  }
})

beforeAll(async () => {
  await seed(await getPayloadClient(), readSeedData().data)
})

it('sends snapshots in read order, so a slow first read never overwrites a newer save', async () => {
  const slug = uniqueSlug('order')
  const { actor } = await createMember()
  await createRoom(actor, { name: 'Order', slug })

  let release!: () => void
  gate.slug = slug
  gate.hold = new Promise((resolve) => (release = resolve))

  // The feed's first read sees score 0, then stalls.
  const controller = new AbortController()
  const feed = readEvents(
    openRoomFeed({ slug, audience: 'overlay', ip: 'test', signal: controller.signal }),
  )

  // Meanwhile a member saves 3.
  const room = (
    await (
      await getPayloadClient()
    ).find({
      collection: 'rooms',
      where: { slug: { equals: slug } },
      depth: 0,
    })
  ).docs[0]
  const saved = saveScoreboard(actor, slug, {
    game: room.liveScoreboard.game,
    logo: null,
    title: '',
    p1Name: '',
    p2Name: '',
    p1Score: 3,
    p2Score: 0,
  })
  const payload = await getPayloadClient()
  await vi.waitFor(async () => {
    const room = (await payload.find({ collection: 'rooms', where: { slug: { equals: slug } } }))
      .docs[0]
    expect(room.liveScoreboard.p1Score).toBe(3)
  })
  await new Promise((resolve) => setTimeout(resolve, 200))

  // The slow read finishes last. The overlay must still end on 3.
  release()
  await saved
  const first = await feed.next()
  const second = await feed.next()
  expect(
    [first, second].map((e) => (e.data as FeedMessage<Snapshot>).snapshot.scoreboard.p1Score),
  ).toEqual([0, 3])

  controller.abort()
  await feed.close().catch(() => {})
})
