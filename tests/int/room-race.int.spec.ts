import { beforeAll, expect, it } from 'vitest'

import type { Actor } from '@/access/actor'
import { getPayloadClient } from '@/lib/payload'
import { relationId } from '@/lib/relationId'
import { createRoom, saveBreak, saveCustomization, saveScoreboard } from '@/rooms/commands'
import { readSeedData, seed } from '@/seed/seed'

import { createMember, uniqueSlug, uploadImage } from './helpers'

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

it('a scoreboard save and a customization save, racing on one room, both survive (0035)', async () => {
  // Its own member: the save limit is 60 a minute per member (0016).
  const { actor, token } = await createMember()
  const payload = await getPayloadClient()
  const marquee = (await uploadImage('marquee-images', token)).id
  const slug = uniqueSlug()
  await createRoom(actor, { name: 'Race', slug })
  const room = (await payload.find({ collection: 'rooms', where: { slug: { equals: slug } } }))
    .docs[0]
  const game = relationId(room.liveScoreboard.game)
  const customization = {
    themeName: room.themeName,
    colors: room.colors,
    overlayTexts: room.overlayTexts,
    tips: [],
    mainLogo: null,
    marquee: [marquee],
    boxes: { style: 'builtIn', p1Image: null, p2Image: null, titleImage: null },
    resolution: '1080',
    games: (room.roomSettings?.games ?? []).map(relationId),
    logos: (room.roomSettings?.logos ?? []).map(relationId),
    titlePresets: [],
  }

  for (let round = 1; round <= 20; round++) {
    const color = `#0000${String(round).padStart(2, '0')}`
    const [scoreboard, customized] = await Promise.all([
      saveScoreboard(actor, slug, {
        game,
        logo: null,
        title: '',
        p1Name: '',
        p2Name: '',
        p1Score: round,
        p2Score: 0,
      }),
      saveCustomization(actor, slug, {
        ...customization,
        colors: { ...room.colors, breakGradientTop: color },
      }),
    ])
    expect([scoreboard.ok, customized.ok]).toEqual([true, true])
    const stored = await payload.findByID({ collection: 'rooms', id: room.id, depth: 0 })
    expect({
      score: stored.liveScoreboard.p1Score,
      color: stored.colors.breakGradientTop,
    }).toEqual({ score: round, color })
  }
})
