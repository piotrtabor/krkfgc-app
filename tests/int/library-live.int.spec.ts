import { randomUUID } from 'node:crypto'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { getPayloadClient } from '@/lib/payload'
import { type FeedMessage, openRoomFeed } from '@/realtime/broadcast'
import { createRoom } from '@/rooms/commands'
import type { Snapshot } from '@/rooms/snapshot'
import { readSeedData, seed } from '@/seed/seed'

import { createMember, readEvents, rest, restUpload, uniqueSlug } from './helpers'
import { png } from './images'

let token: string
let actor: Awaited<ReturnType<typeof createMember>>['actor']
const open: (() => Promise<void>)[] = []

beforeAll(async () => {
  const payload = await getPayloadClient()
  await seed(payload, readSeedData().data)
  ;({ token, actor } = await createMember())
})

afterEach(async () => {
  await Promise.all(open.splice(0).map((close) => close()))
})

function openFeed(slug: string) {
  const controller = new AbortController()
  const events = readEvents(
    openRoomFeed({ slug, audience: 'overlay', ip: 'test', signal: controller.signal }),
  )
  open.push(async () => {
    controller.abort()
    await events.close().catch(() => {})
  })
  return events
}

async function newGame() {
  const payload = await getPayloadClient()
  const suffix = randomUUID().slice(0, 6)
  const screenshot = await restUpload('/game-screenshots', {
    token,
    file: { name: 'shot.png', type: 'image/png', bytes: png(16, 9) },
    data: { name: `Shot ${suffix}` },
  })
  return payload.create({
    collection: 'games',
    data: {
      name: `Game ${suffix}`,
      shortCode: `g-${suffix}`,
      screenshot: screenshot.body.doc.id,
      hudLayout: { playersTop: 0, playersGap: 400, titleTop: 0, logoTop: 922 },
    },
  })
}

/** A room showing this game on its scoreboard. */
async function roomShowing(gameId: number) {
  const slug = uniqueSlug()
  expect(await createRoom(actor, { name: `Room ${slug}`, slug })).toMatchObject({ ok: true })
  const payload = await getPayloadClient()
  const room = (await payload.find({ collection: 'rooms', where: { slug: { equals: slug } } }))
    .docs[0]
  await payload.update({
    collection: 'rooms',
    id: room.id,
    data: { liveScoreboard: { ...room.liveScoreboard, game: gameId } },
  })
  return slug
}

describe('a library edit reaches open overlays (L4, 0007)', () => {
  it("a game edited in /admin: the room's overlay gets the new HUD layout", async () => {
    const game = await newGame()
    const slug = await roomShowing(game.id)
    const feed = openFeed(slug)
    await feed.next()

    const response = await rest('PATCH', `/games/${game.id}`, {
      token,
      body: { hudLayout: { ...game.hudLayout, logoTop: 900 } },
    })
    expect(response.status).toBe(200)

    const update = (await feed.next()).data as FeedMessage<Snapshot>
    expect(update.snapshot.scoreboard.game?.hudLayout.logoTop).toBe(900)
  })

  it('an unused game edited: the overlay gets nothing', async () => {
    const shown = await newGame()
    const slug = await roomShowing(shown.id)
    // Made after the room, so the room doesn't offer it (createRoom offers every game).
    const unused = await newGame()
    const feed = openFeed(slug)
    await feed.next()

    await rest('PATCH', `/games/${unused.id}`, { token, body: { name: 'Renamed' } })

    await expect(feed.next(1000)).rejects.toThrow('No SSE event arrived in time')
  })
})
