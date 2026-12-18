import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { getPayloadClient } from '@/lib/payload'
import { type FeedMessage, openRoomFeed } from '@/realtime/broadcast'
import { createRoom, saveScoreboard } from '@/rooms/commands'
import type { Audience, DashboardSnapshot, Snapshot } from '@/rooms/snapshot'
import { readSeedData, seed } from '@/seed/seed'

import {
  createGame,
  createMember,
  readEvents,
  rest,
  restUpload,
  uniqueSlug,
  uploadImage,
} from './helpers'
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

function openFeed(slug: string, audience: Audience = 'overlay') {
  const controller = new AbortController()
  const events = readEvents(openRoomFeed({ slug, audience, ip: 'test', signal: controller.signal }))
  open.push(async () => {
    controller.abort()
    await events.close().catch(() => {})
  })
  return events
}

async function firstGameId() {
  const payload = await getPayloadClient()
  return (await payload.find({ collection: 'games', sort: 'createdAt', limit: 1 })).docs[0].id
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
    const game = await createGame(token)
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

  it("a logo's image replaced in /admin: the room's overlay gets a new URL (L4)", async () => {
    const logo = await uploadImage('logos', token)
    const slug = uniqueSlug()
    // Made after the logo, so the room offers it and can show it.
    expect(await createRoom(actor, { name: `Room ${slug}`, slug })).toMatchObject({ ok: true })
    expect(
      await saveScoreboard(actor, slug, {
        game: await firstGameId(),
        logo: logo.id,
        title: '',
        p1Name: '',
        p2Name: '',
        p1Score: 0,
        p2Score: 0,
      }),
    ).toMatchObject({ ok: true })
    const feed = openFeed(slug)
    const before = ((await feed.next()).data as FeedMessage<Snapshot>).snapshot.scoreboard.logo

    // Payload stores updatedAt in milliseconds; make sure the edit lands in a new one.
    await new Promise((resolve) => setTimeout(resolve, 5))
    const response = await restUpload(`/logos/${logo.id}`, {
      token,
      method: 'PATCH',
      file: { name: 'replaced.png', type: 'image/png', bytes: png(24, 28) },
    })
    expect(response.status).toBe(200)
    expect(response.body.doc).toMatchObject({ width: 24, height: 28 })

    const after = ((await feed.next()).data as FeedMessage<Snapshot>).snapshot.scoreboard.logo
    expect(after?.url).toMatch(/\?v=\d+$/)
    expect(after?.url).not.toBe(before?.url)
  })

  it('an unused game edited: the overlay gets nothing', async () => {
    const shown = await createGame(token)
    const slug = await roomShowing(shown.id)
    // Made after the room, so the room doesn't offer it (createRoom offers every game).
    const unused = await createGame(token)
    const feed = openFeed(slug)
    await feed.next()

    await rest('PATCH', `/games/${unused.id}`, { token, body: { name: 'Renamed' } })

    await expect(feed.next(1000)).rejects.toThrow('No SSE event arrived in time')
  })
})

it("the dashboard gets each offered game's screenshot URL, for the desktop preview (D2)", async () => {
  const screenshot = await uploadImage('game-screenshots', token)
  const game = await createGame(token, { screenshot: screenshot.id })
  const slug = uniqueSlug()
  // Made after the game, so the room offers it.
  expect(await createRoom(actor, { name: `Room ${slug}`, slug })).toMatchObject({ ok: true })

  const { snapshot } = (await openFeed(slug, 'dashboard').next())
    .data as FeedMessage<DashboardSnapshot>

  expect(snapshot.dashboard.games.find(({ id }) => id === game.id)?.screenshot).toEqual({
    url: `${screenshot.url}?v=${Date.parse(screenshot.updatedAt)}`,
  })
})

describe('a library delete reaches open dashboards (L3)', () => {
  it("a game a room only offers, deleted in /admin: the dashboard's list loses it", async () => {
    const game = await createGame(token)
    const slug = uniqueSlug()
    // Made after the game, so the room offers it.
    expect(await createRoom(actor, { name: `Room ${slug}`, slug })).toMatchObject({ ok: true })
    const feed = openFeed(slug, 'dashboard')
    const games = async () =>
      ((await feed.next()).data as FeedMessage<DashboardSnapshot>).snapshot.dashboard.games.map(
        ({ id }) => id,
      )
    expect(await games()).toContain(game.id)

    expect((await rest('DELETE', `/games/${game.id}`, { token })).status).toBe(200)

    expect(await games()).not.toContain(game.id)
  })
})

it("a logo a room only offers, renamed in /admin: the dashboard's dropdown gets the new name (L4)", async () => {
  const logo = await uploadImage('logos', token)
  const slug = uniqueSlug()
  // Made after the logo, so the room offers it.
  expect(await createRoom(actor, { name: `Room ${slug}`, slug })).toMatchObject({ ok: true })
  const feed = openFeed(slug, 'dashboard')
  const offeredName = async () =>
    ((await feed.next()).data as FeedMessage<DashboardSnapshot>).snapshot.dashboard.logos.find(
      ({ id }) => id === logo.id,
    )?.name
  expect(await offeredName()).toBeDefined()

  expect(
    (await rest('PATCH', `/logos/${logo.id}`, { token, body: { name: 'Renamed' } })).status,
  ).toBe(200)

  expect(await offeredName()).toBe('Renamed')
})
