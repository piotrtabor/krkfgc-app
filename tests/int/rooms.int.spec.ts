import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import type { Actor } from '@/access/actor'
import { getPayloadClient } from '@/lib/payload'
import { openFeedCount, openRoomFeed } from '@/realtime/broadcast'
import { createRoom, saveScoreboard } from '@/rooms/commands'
import type { Snapshot } from '@/rooms/snapshot'
import { readSeedData, seed } from '@/seed/seed'

import { createMember, readEvents, uniqueSlug } from './helpers'

let actor: Actor
const open: { close: () => Promise<void> }[] = []

function openFeed(slug: string) {
  const controller = new AbortController()
  const events = readEvents(openRoomFeed({ slug, audience: 'overlay', signal: controller.signal }))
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
    expect(await saveScoreboard(actor, slug, input)).toEqual({ ok: true })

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

  it("keeps the room's game, even when the input names another", async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Game', slug })
    const payload = await getPayloadClient()
    const other = (
      await payload.find({ collection: 'games', where: { shortCode: { equals: 'sf6' } } })
    ).docs[0]

    // A server action takes whatever the browser sends, so the input may
    // carry fields the form never has.
    const input = { p1Name: 'Daigo', p2Name: 'Justin', p1Score: 1, p2Score: 0, game: other.id }
    expect(await saveScoreboard(actor, slug, input)).toEqual({ ok: true })

    const stored = (
      await payload.find({ collection: 'rooms', where: { slug: { equals: slug } }, depth: 1 })
    ).docs[0]
    const game = stored.liveScoreboard.game
    expect(typeof game === 'object' && game.shortCode).toBe('bbcf')
  })

  it('rejects a negative score and changes nothing', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Bad', slug })
    const result = await saveScoreboard(actor, slug, {
      p1Name: '',
      p2Name: '',
      p1Score: -1,
      p2Score: 0,
    })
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
    const input = { p1Name: 'Intruder', p2Name: '', p1Score: 9, p2Score: 0 }
    expect(await saveScoreboard(null, slug, input)).toEqual({ ok: false, error: 'unauthenticated' })

    const payload = await getPayloadClient()
    const stored = (await payload.find({ collection: 'rooms', where: { slug: { equals: slug } } }))
      .docs[0]
    expect(stored.liveScoreboard).toMatchObject({ p1Name: '', p1Score: 0 })
  })

  it('returns not-found for an unknown room', async () => {
    expect(
      await saveScoreboard(actor, uniqueSlug('missing'), {
        p1Name: '',
        p2Name: '',
        p1Score: 0,
        p2Score: 0,
      }),
    ).toEqual({ ok: false, error: 'not-found' })
  })
})

describe('room feed', () => {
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
