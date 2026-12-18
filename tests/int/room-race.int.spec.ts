import { beforeAll, expect, it } from 'vitest'

import type { Actor } from '@/access/actor'
import { getPayloadClient } from '@/lib/payload'
import { createRoom, saveBreak, saveScoreboard } from '@/rooms/commands'
import { readSeedData, seed } from '@/seed/seed'

import { createMember, uniqueSlug } from './helpers'

let actor: Actor

beforeAll(async () => {
  const payload = await getPayloadClient()
  await seed(payload, readSeedData().data)
  actor = (await createMember()).actor
})

it('a scoreboard save and a break save, racing on one room, both survive (0035)', async () => {
  const payload = await getPayloadClient()
  const slug = uniqueSlug()
  await createRoom(actor, { name: 'Race', slug })
  const room = (await payload.find({ collection: 'rooms', where: { slug: { equals: slug } } }))
    .docs[0]
  const game = typeof room.liveScoreboard.game === 'object' ? room.liveScoreboard.game.id : 0

  for (let round = 1; round <= 20; round++) {
    const text = `Round ${round}`
    await Promise.all([
      saveScoreboard(actor, slug, {
        game,
        logo: null,
        title: '',
        p1Name: '',
        p2Name: '',
        p1Score: round,
        p2Score: 0,
      }),
      saveBreak(actor, slug, {
        showMessage: true,
        messageType: 'custom',
        customAbove: '',
        customText: text,
        timer: { hh: 0, mm: 0, tomorrow: true },
        showTips: true,
      }),
    ])
    const stored = await payload.findByID({ collection: 'rooms', id: room.id, depth: 0 })
    expect({ score: stored.liveScoreboard.p1Score, text: stored.liveBreak?.customText }).toEqual({
      score: round,
      text,
    })
  }
})
