import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import type { Actor } from '@/access/actor'
import { getPayloadClient } from '@/lib/payload'
import { openFeedCount, openRoomFeed } from '@/realtime/broadcast'
import { createRoom, saveScoreboard } from '@/rooms/commands'
import type { DashboardSnapshot, Snapshot } from '@/rooms/snapshot'
import { DEFAULT_TITLE_PRESETS } from '@/rooms/rules'
import { readSeedData, seed } from '@/seed/seed'

import { createMember, readEvents, uniqueSlug } from './helpers'

let actor: Actor
let games: { id: number; shortCode: string }[]
const gameId = (shortCode: string) => games.find((game) => game.shortCode === shortCode)!.id

/** A valid scoreboard save; tests change what they need. */
const scoreboard = (change: Record<string, unknown> = {}) => ({
  game: gameId('bbcf'),
  title: '',
  p1Name: '',
  p2Name: '',
  p1Score: 0,
  p2Score: 0,
  ...change,
})

async function storedRoom(slug: string) {
  const payload = await getPayloadClient()
  return (await payload.find({ collection: 'rooms', where: { slug: { equals: slug } }, depth: 0 }))
    .docs[0]
}
const open: { close: () => Promise<void> }[] = []

function openFeed(slug: string, audience: 'overlay' | 'dashboard' = 'overlay') {
  const controller = new AbortController()
  const events = readEvents(openRoomFeed({ slug, audience, signal: controller.signal }))
  open.push({
    close: async () => {
      controller.abort()
      await events.close().catch(() => {})
    },
  })
  return events
}

beforeAll(async () => {
  const payload = await getPayloadClient()
  await seed(payload, readSeedData().data)
  actor = (await createMember()).actor
  games = (await payload.find({ collection: 'games', sort: 'createdAt', limit: 100 })).docs
})

afterEach(async () => {
  await Promise.all(open.splice(0).map((feed) => feed.close()))
})

describe('createRoom', () => {
  it('creates a room with a copy of the default theme and the first game', async () => {
    const slug = uniqueSlug()
    expect(await createRoom(actor, { name: 'Stacja', slug })).toEqual({ ok: true, slug })

    const payload = await getPayloadClient()
    const room = (
      await payload.find({ collection: 'rooms', where: { slug: { equals: slug } }, depth: 1 })
    ).docs[0]
    expect(room.createdBy).toMatchObject({ id: actor.userId })
    expect(room.themeName).toBe('bijatyki')
    expect(room.colors.boxFrameCenter).toBe('#b72025')
    expect(typeof room.liveScoreboard.game === 'object' && room.liveScoreboard.game.shortCode).toBe(
      'bbcf',
    )
    expect(room.liveScoreboard.title).toBe('')
  })

  it("offers every game and the default title presets, until customization edits them (10)", async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Lists', slug })
    const room = await storedRoom(slug)
    expect(room.roomSettings?.games).toEqual(games.map((game) => game.id))
    expect(room.roomSettings?.titlePresets?.map((preset) => preset.text)).toEqual([
      ...DEFAULT_TITLE_PRESETS,
    ])
    expect(DEFAULT_TITLE_PRESETS).toContain('KRK FGC SF6 Swiss')
  })

  it('refuses a slug that is already used', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'One', slug })
    expect(await createRoom(actor, { name: 'Two', slug })).toMatchObject({
      ok: false,
      error: 'slug-taken',
    })
  })

  it('returns field messages for invalid input', async () => {
    expect(await createRoom(actor, { name: '', slug: 'Bad Slug' })).toMatchObject({
      ok: false,
      error: 'invalid',
      details: { name: expect.any(String), slug: expect.any(String) },
    })
  })

  it('refuses without an actor', async () => {
    expect(await createRoom(null, { name: 'X', slug: uniqueSlug() })).toEqual({
      ok: false,
      error: 'unauthenticated',
    })
  })

  it('creates one room when two members take the same slug at once', async () => {
    const slug = uniqueSlug('race')
    // Both calls may pass the existence check before either inserts; then
    // the unique index decides. Either way, exactly one wins.
    const results = await Promise.all([
      createRoom(actor, { name: 'A', slug }),
      createRoom(actor, { name: 'B', slug }),
    ])
    expect(results.map((result) => result.ok).sort()).toEqual([false, true])
    expect(results.find((result) => !result.ok)).toMatchObject({ error: 'slug-taken' })

    const payload = await getPayloadClient()
    expect(
      (await payload.count({ collection: 'rooms', where: { slug: { equals: slug } } })).totalDocs,
    ).toBe(1)
  })

  it('refuses a theme that does not exist', async () => {
    const slug = uniqueSlug()
    expect(await createRoom(actor, { name: 'X', slug, themeName: 'no-such-theme' })).toMatchObject({
      ok: false,
      error: 'no-theme',
    })
    const payload = await getPayloadClient()
    expect(
      (await payload.count({ collection: 'rooms', where: { slug: { equals: slug } } })).totalDocs,
    ).toBe(0)
  })
})

describe('saveScoreboard', () => {
  it('persists the save, then sends the new snapshot to open feeds (0028)', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Feed', slug })
    const feed = openFeed(slug)
    expect((await feed.next()).event).toBe('snapshot')

    const input = { p1Name: 'Daigo', p2Name: 'Justin', p1Score: 3, p2Score: 2 }
    expect(await saveScoreboard(actor, slug, scoreboard(input))).toMatchObject({ ok: true })

    // The broadcast snapshot is read back from Postgres, so seeing the new
    // values here shows the write happened before the broadcast.
    const update = await feed.next()
    expect(update.event).toBe('snapshot')
    expect((update.data as Snapshot).scoreboard).toMatchObject(input)

    const payload = await getPayloadClient()
    const stored = (await payload.find({ collection: 'rooms', where: { slug: { equals: slug } } }))
      .docs[0]
    expect(stored.liveScoreboard).toMatchObject(input)
  })

  it('saves the game and title, and who saved when', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Game', slug })
    const before = Date.now()
    const input = scoreboard({ game: gameId('sf6'), title: ' Grand Finals ' })
    // The values as stored (trimmed), so the dashboard's draft can close on them.
    const result = await saveScoreboard(actor, slug, input)
    expect(result).toMatchObject({ ok: true, saved: { ...input, title: 'Grand Finals' } })

    const live = (await storedRoom(slug)).liveScoreboard
    // The tab that saved knows its own save by this time (issue 05, Decisions).
    expect(result.ok && result.savedAt).toBe(live.savedAt)
    expect(live).toMatchObject({ game: gameId('sf6'), title: 'Grand Finals', savedBy: actor.userId })
    expect(new Date(live.savedAt!).getTime()).toBeGreaterThanOrEqual(before - 1000)
  })

  it("refuses a game the room doesn't offer", async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Offer', slug })
    const payload = await getPayloadClient()
    const room = await storedRoom(slug)
    await payload.update({
      collection: 'rooms',
      id: room.id,
      data: { roomSettings: { games: [gameId('bbcf')] } },
      overrideAccess: true,
    })

    expect(await saveScoreboard(actor, slug, scoreboard({ game: gameId('t8') }))).toMatchObject({
      ok: false,
      error: 'invalid',
      details: { game: "This room doesn't offer that game" },
    })
    expect((await storedRoom(slug)).liveScoreboard.game).toBe(gameId('bbcf'))
  })

  it('refuses the 61st save in a minute with how long to wait (0016)', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Busy', slug })
    const { actor: busy } = await createMember()
    // Every attempt counts, even an invalid one, so these 60 write nothing.
    for (let i = 0; i < 60; i++) {
      expect(await saveScoreboard(busy, slug, { p1Score: -1 })).toMatchObject({ error: 'invalid' })
    }
    const refused = await saveScoreboard(busy, slug, scoreboard({ p1Name: 'Late' }))
    expect(refused).toMatchObject({ ok: false, error: 'rate-limited' })
    expect(refused.ok === false && refused.retryAfterS).toBeGreaterThan(0)
    expect((await storedRoom(slug)).liveScoreboard.p1Name).toBe('')

    // The limit is per member: someone else still saves.
    expect(await saveScoreboard(actor, slug, scoreboard({ p1Name: 'Other' }))).toMatchObject({
      ok: true,
    })
  })

  it('rejects a negative score and changes nothing', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Bad', slug })
    const result = await saveScoreboard(actor, slug, scoreboard({ p1Score: -1 }))
    expect(result).toMatchObject({
      ok: false,
      error: 'invalid',
      details: { p1Score: expect.any(String) },
    })

    const payload = await getPayloadClient()
    const stored = (await payload.find({ collection: 'rooms', where: { slug: { equals: slug } } }))
      .docs[0]
    expect(stored.liveScoreboard).toMatchObject({ p1Score: 0, p2Score: 0 })
  })

  it('refuses without an actor and changes nothing', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Guarded', slug })
    const input = scoreboard({ p1Name: 'Intruder', p1Score: 9 })
    expect(await saveScoreboard(null, slug, input)).toEqual({ ok: false, error: 'unauthenticated' })

    const payload = await getPayloadClient()
    const stored = (await payload.find({ collection: 'rooms', where: { slug: { equals: slug } } }))
      .docs[0]
    expect(stored.liveScoreboard).toMatchObject({ p1Name: '', p1Score: 0 })
  })

  it('returns not-found for an unknown room', async () => {
    expect(
      await saveScoreboard(actor, uniqueSlug('missing'), scoreboard()),
    ).toEqual({ ok: false, error: 'not-found' })
  })
})

describe('room feed', () => {
  it('gives the overlay the title, but never a display name or a save time (F3)', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Public', slug })
    await saveScoreboard(actor, slug, scoreboard({ title: 'Grand Finals', p1Name: 'Daigo' }))
    const savedAt = (await storedRoom(slug)).liveScoreboard.savedAt!

    const { event, data } = await openFeed(slug).next()
    expect(event).toBe('snapshot')
    expect((data as Snapshot).scoreboard).toMatchObject({ title: 'Grand Finals', p1Name: 'Daigo' })
    const json = JSON.stringify(data)
    expect(json).not.toContain(actor.displayName)
    expect(json).not.toContain(savedAt)
    expect(json).not.toContain(savedAt.slice(0, 16))
    expect(data).not.toHaveProperty('dashboard')
  })

  it('gives the dashboard who saved when, and the room\'s games and title presets', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Members', slug })
    const before = await openFeed(slug, 'dashboard').next()
    expect((before.data as DashboardSnapshot).dashboard.lastSave).toBeNull()

    const input = scoreboard({ game: gameId('sf6'), title: 'Top 8', p1Score: 2 })
    await saveScoreboard(actor, slug, input)
    const { data } = await openFeed(slug, 'dashboard').next()
    const { dashboard } = data as DashboardSnapshot
    expect(dashboard.scoreboard).toEqual(input)
    expect(dashboard.lastSave).toEqual({
      by: actor.displayName,
      at: (await storedRoom(slug)).liveScoreboard.savedAt,
    })
    expect(dashboard.games.map((game) => game.shortCode)).toEqual(games.map((g) => g.shortCode))
    expect(dashboard.games[0]).toEqual({ id: games[0].id, name: expect.any(String), shortCode: games[0].shortCode })
    expect(dashboard.titlePresets).toEqual([...DEFAULT_TITLE_PRESETS])
  })

  it('names a deleted member "a removed member"', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Gone', slug })
    const { actor: leaving, user } = await createMember()
    await saveScoreboard(leaving, slug, scoreboard())
    const payload = await getPayloadClient()
    await payload.delete({ collection: 'users', id: user.id, overrideAccess: true })

    const { data } = await openFeed(slug, 'dashboard').next()
    expect((data as DashboardSnapshot).dashboard.lastSave).toMatchObject({
      by: 'a removed member',
    })
  })

  it('tells a feed for an unknown slug "not-found", then sends the room once it is created (0048)', async () => {
    const slug = uniqueSlug('later')
    const feed = openFeed(slug)
    expect(await feed.next()).toEqual({ event: 'not-found', data: { slug } })

    await createRoom(actor, { name: 'Later', slug })
    const created = await feed.next()
    expect(created.event).toBe('snapshot')
    expect((created.data as Snapshot).slug).toBe(slug)
  })

  it('forgets a feed when it closes', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Close', slug })
    const controller = new AbortController()
    const events = readEvents(
      openRoomFeed({ slug, audience: 'overlay', signal: controller.signal }),
    )
    await events.next()
    expect(openFeedCount(slug)).toBe(1)
    controller.abort()
    expect(openFeedCount(slug)).toBe(0)
  })
})
