import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import type { Actor } from '@/access/actor'
import { getPayloadClient } from '@/lib/payload'
import { type FeedMessage, openFeedCount, openRoomFeed } from '@/realtime/broadcast'
import type { Game } from '@/payload-types'
import { createRoom, deleteRoom, renameRoom, saveBreak, saveScoreboard } from '@/rooms/commands'
import type { DashboardSnapshot, Snapshot } from '@/rooms/snapshot'
import { DEFAULT_TITLE_PRESETS } from '@/rooms/rules'
import { readSeedData, seed } from '@/seed/seed'

import { createMember, readEvents, rest, uniqueSlug, uploadImage } from './helpers'

let actor: Actor
let games: Pick<Game, 'id' | 'shortCode' | 'hudLayout'>[]
const gameId = (shortCode: string) => games.find((game) => game.shortCode === shortCode)!.id

/** A valid scoreboard save; tests change what they need. */
const scoreboard = (change: Record<string, unknown> = {}) => ({
  game: gameId('bbcf'),
  logo: null,
  title: '',
  p1Name: '',
  p2Name: '',
  p1Score: 0,
  p2Score: 0,
  ...change,
})

/** A valid break save; tests change what they need. */
const breakTab = (change: Record<string, unknown> = {}) => ({
  showMessage: true,
  messageType: 'custom',
  customAbove: '',
  customText: 'Top 8',
  // Midnight tomorrow in Warsaw is always in the future.
  timer: { hh: 0, mm: 0, tomorrow: true },
  showTips: true,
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
  const events = readEvents(openRoomFeed({ slug, audience, ip: 'test', signal: controller.signal }))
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

  it("copies the theme's break gradient, overlay texts and tips", async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Break', slug })
    const payload = await getPayloadClient()
    const theme = (
      await payload.find({ collection: 'themes', where: { name: { equals: 'bijatyki' } } })
    ).docs[0]
    const room = await storedRoom(slug)

    expect(room.colors.breakGradientTop).toBe(theme.colors.breakGradientTop)
    expect(room.overlayTexts).toEqual(theme.overlayTexts)
    expect(room.overlayTexts.tipsHeading).toBe('Czy wiesz, że...')
    expect(room.tips?.map((tip) => tip.text)).toEqual(theme.tips?.map((tip) => tip.text))
    expect(room.tips?.length).toBeGreaterThan(0)
  })

  it("copies the theme's images, and starts at 1920×1080 (issue 10, Decisions)", async () => {
    const { token } = await createMember()
    const [logo, marqueeA, marqueeB, p1, p2, title] = await Promise.all([
      uploadImage('logos', token),
      uploadImage('marquee-images', token),
      uploadImage('marquee-images', token),
      uploadImage('box-images', token),
      uploadImage('box-images', token),
      uploadImage('box-images', token),
    ])
    const payload = await getPayloadClient()
    const bijatyki = (
      await payload.find({ collection: 'themes', where: { name: { equals: 'bijatyki' } } })
    ).docs[0]
    const themeName = uniqueSlug('theme')
    await payload.create({
      collection: 'themes',
      data: {
        name: themeName,
        colors: bijatyki.colors,
        overlayTexts: bijatyki.overlayTexts,
        mainLogo: logo.id,
        // Out of upload order, to show the order is the theme's.
        marquee: [marqueeB.id, marqueeA.id],
        boxes: { style: 'images', p1Image: p1.id, p2Image: p2.id, titleImage: title.id },
      },
    })
    const slug = uniqueSlug()

    await createRoom(actor, { name: 'Images', slug, themeName })

    const room = await storedRoom(slug)
    expect(room.mainLogo).toBe(logo.id)
    expect(room.marquee).toEqual([marqueeB.id, marqueeA.id])
    expect(room.boxes).toEqual({
      style: 'images',
      p1Image: p1.id,
      p2Image: p2.id,
      titleImage: title.id,
    })
    expect(room.roomSettings?.resolution).toBe('1080')
  })

  it('offers every game and the default title presets, until customization edits them (10)', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Lists', slug })
    const room = await storedRoom(slug)
    expect(room.roomSettings?.games).toEqual(games.map((game) => game.id))
    expect(room.roomSettings?.titlePresets?.map((preset) => preset.text)).toEqual([
      ...DEFAULT_TITLE_PRESETS,
    ])
    expect(DEFAULT_TITLE_PRESETS).toContain('KRK FGC SF6 Swiss')
  })

  it('offers every logo and shows the oldest, as for games (issue 09, Decisions)', async () => {
    const { token } = await createMember()
    // An older logo last by name, then the newest, first by name: the room
    // must start on the older one, whatever else the library holds.
    await uploadImage('logos', token, `zzz ${uniqueSlug()}`)
    const firstByName = await uploadImage('logos', token, `000 ${uniqueSlug()}`)
    const payload = await getPayloadClient()
    const find = async (sort: string) =>
      (await payload.find({ collection: 'logos', sort, pagination: false })).docs
    expect((await find('name'))[0].id).toBe(firstByName.id)
    const logos = await find('createdAt')
    const slug = uniqueSlug()

    await createRoom(actor, { name: 'Logos', slug })

    const room = await storedRoom(slug)
    expect([...room.roomSettings!.logos!].sort()).toEqual(logos.map((logo) => logo.id).sort())
    expect(room.liveScoreboard.logo).toBe(logos[0].id)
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
    expect((update.data as FeedMessage<Snapshot>).snapshot.scoreboard).toMatchObject(input)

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
    expect(live).toMatchObject({
      game: gameId('sf6'),
      title: 'Grand Finals',
      savedBy: actor.userId,
    })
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

  it('saves a logo the room offers, and "No logo"', async () => {
    const { token } = await createMember()
    const uploaded = await uploadImage('logos', token)
    const logo = uploaded.id
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Logo save', slug })

    expect(await saveScoreboard(actor, slug, scoreboard({ logo }))).toMatchObject({ ok: true })
    expect((await storedRoom(slug)).liveScoreboard.logo).toBe(logo)

    expect(await saveScoreboard(actor, slug, scoreboard({ logo: null }))).toMatchObject({
      ok: true,
    })
    expect((await storedRoom(slug)).liveScoreboard.logo).toBeNull()
  })

  it("refuses a logo the room doesn't offer", async () => {
    const { token } = await createMember()
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Logo offer', slug })
    // Uploaded after the room, so the room doesn't offer it.
    const uploaded = await uploadImage('logos', token)
    const before = (await storedRoom(slug)).liveScoreboard.logo

    expect(await saveScoreboard(actor, slug, scoreboard({ logo: uploaded.id }))).toMatchObject({
      ok: false,
      error: 'invalid',
      details: { logo: "This room doesn't offer that logo" },
    })
    expect((await storedRoom(slug)).liveScoreboard.logo).toBe(before)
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
    expect(await saveScoreboard(actor, uniqueSlug('missing'), scoreboard())).toEqual({
      ok: false,
      error: 'not-found',
    })
  })
})

describe('saveBreak', () => {
  it('persists the save with the timer as an instant, then sends the new snapshot (0010, 0028)', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Break feed', slug })
    const feed = openFeed(slug)
    await feed.next()

    const result = await saveBreak(actor, slug, breakTab({ messageType: 'timer', showTips: false }))
    expect(result).toMatchObject({ ok: true, saved: { messageType: 'timer', showTips: false } })

    const update = (await feed.next()).data as FeedMessage<Snapshot>
    const target = update.snapshot.break.timerTarget!
    expect(update.snapshot.break).toMatchObject({ messageType: 'timer', showTips: false })
    // Midnight in Warsaw is 23:00 or 22:00 UTC, within the next 24 hours.
    expect(new Date(target).getUTCMinutes()).toBe(0)
    expect([22, 23]).toContain(new Date(target).getUTCHours())
    expect(new Date(target).getTime() - Date.now()).toBeLessThanOrEqual(24 * 3_600_000)

    const live = (await storedRoom(slug)).liveBreak
    expect(new Date(live.timerTarget!).toISOString()).toBe(target)
    expect(live).toMatchObject({ savedBy: actor.userId })
    expect(result.ok && result.savedAt).toBe(live.savedAt)
  })

  it('rejects a timer time that has passed, saying what to do, and changes nothing', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Late', slug })
    // Midnight today in Warsaw is never in the future.
    const past = breakTab({ messageType: 'timer', timer: { hh: 0, mm: 0, tomorrow: false } })
    expect(await saveBreak(actor, slug, past)).toEqual({
      ok: false,
      error: 'invalid',
      details: { timer: '0:00 has passed. Tick "tomorrow" for 0:00 tomorrow.' },
    })
    expect((await storedRoom(slug)).liveBreak.messageType).toBe('default')
  })

  it('returns field messages for invalid input', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Bad break', slug })
    expect(await saveBreak(actor, slug, breakTab({ customText: 'x'.repeat(65) }))).toMatchObject({
      ok: false,
      error: 'invalid',
      details: { customText: 'A message is at most 64 characters' },
    })
  })

  it('shares the save limit with the scoreboard tab (0016)', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Busy break', slug })
    const { actor: busy } = await createMember()
    for (let i = 0; i < 60; i++) await saveScoreboard(busy, slug, { p1Score: -1 })
    expect(await saveBreak(busy, slug, breakTab())).toMatchObject({
      ok: false,
      error: 'rate-limited',
    })
  })

  it('refuses without an actor, and returns not-found for an unknown room', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Guarded break', slug })
    expect(await saveBreak(null, slug, breakTab())).toEqual({ ok: false, error: 'unauthenticated' })
    expect((await storedRoom(slug)).liveBreak.customText).toBe('')
    expect(await saveBreak(actor, uniqueSlug('missing'), breakTab())).toEqual({
      ok: false,
      error: 'not-found',
    })
  })
})

describe('room feed', () => {
  it("sends the server's time with every message, for the countdown (issue 07, Decisions)", async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Clock', slug })
    const before = Date.now()
    const { data } = await openFeed(slug).next()
    const { serverTime } = data as FeedMessage<Snapshot>
    expect(serverTime).toBeGreaterThanOrEqual(before)
    expect(serverTime).toBeLessThanOrEqual(Date.now())
  })

  it('gives the dashboard the saved break and who saved it, but never the overlay', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Break members', slug })
    await saveBreak(actor, slug, breakTab({ customAbove: 'Next', customText: 'Finals' }))
    const savedAt = (await storedRoom(slug)).liveBreak.savedAt!

    const dashboard = (
      (await openFeed(slug, 'dashboard').next()).data as FeedMessage<DashboardSnapshot>
    ).snapshot.dashboard
    expect(dashboard.break.saved).toMatchObject({ customAbove: 'Next', customText: 'Finals' })
    expect(dashboard.break.lastSave).toEqual({ by: actor.displayName, at: savedAt })

    const overlay = JSON.stringify((await openFeed(slug).next()).data)
    expect(overlay).toContain('Finals')
    expect(overlay).not.toContain(actor.displayName)
    expect(overlay).not.toContain(savedAt)
  })

  it('gives the overlay the title, but never a display name or a save time (F3)', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Public', slug })
    await saveScoreboard(actor, slug, scoreboard({ title: 'Grand Finals', p1Name: 'Daigo' }))
    const savedAt = (await storedRoom(slug)).liveScoreboard.savedAt!

    const { event, data } = await openFeed(slug).next()
    expect(event).toBe('snapshot')
    expect((data as FeedMessage<Snapshot>).snapshot.scoreboard).toMatchObject({
      title: 'Grand Finals',
      p1Name: 'Daigo',
    })
    const json = JSON.stringify(data)
    expect(json).not.toContain(actor.displayName)
    expect(json).not.toContain(savedAt)
    expect(json).not.toContain(savedAt.slice(0, 16))
    expect((data as FeedMessage<Snapshot>).snapshot).not.toHaveProperty('dashboard')
  })

  it("gives the dashboard who saved when, and the room's games and title presets", async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Members', slug })
    const before = await openFeed(slug, 'dashboard').next()
    expect(
      (before.data as FeedMessage<DashboardSnapshot>).snapshot.dashboard.scoreboard.lastSave,
    ).toBeNull()

    const input = scoreboard({ game: gameId('sf6'), title: 'Top 8', p1Score: 2 })
    await saveScoreboard(actor, slug, input)
    const { data } = await openFeed(slug, 'dashboard').next()
    const { dashboard } = (data as FeedMessage<DashboardSnapshot>).snapshot
    expect(dashboard.scoreboard.saved).toEqual(input)
    expect(dashboard.scoreboard.lastSave).toEqual({
      by: actor.displayName,
      at: (await storedRoom(slug)).liveScoreboard.savedAt,
    })
    expect(dashboard.games.map((game) => game.shortCode)).toEqual(games.map((g) => g.shortCode))
    expect(dashboard.games[0]).toEqual({
      id: games[0].id,
      name: expect.any(String),
      shortCode: games[0].shortCode,
      // For the desktop preview (D2); the screenshot's URL is checked in library-live.
      hudLayout: games[0].hudLayout,
      screenshot: { url: expect.stringContaining('/api/game-screenshots/file/') },
    })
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
    expect(
      (data as FeedMessage<DashboardSnapshot>).snapshot.dashboard.scoreboard.lastSave,
    ).toMatchObject({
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
    expect((created.data as FeedMessage<Snapshot>).snapshot.slug).toBe(slug)
  })

  it('forgets a feed when it closes', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Close', slug })
    const controller = new AbortController()
    const events = readEvents(
      openRoomFeed({ slug, audience: 'overlay', ip: 'test', signal: controller.signal }),
    )
    await events.next()
    expect(openFeedCount(slug)).toBe(1)
    controller.abort()
    expect(openFeedCount(slug)).toBe(0)
  })
})

describe('renameRoom', () => {
  it('saves the new name and keeps the slug, even when asked to change it (0006)', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Old', slug })
    expect(await renameRoom(actor, { slug, name: '  New name ', newSlug: 'other' })).toEqual({
      ok: true,
      name: 'New name',
    })
    expect(await storedRoom(slug)).toMatchObject({ name: 'New name', slug })
  })

  it('lets any member rename a room (0005)', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Old', slug })
    const other = (await createMember()).actor
    expect(await renameRoom(other, { slug, name: 'Theirs' })).toMatchObject({ ok: true })
  })

  it('returns a field message for an invalid name, and changes nothing', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Old', slug })
    expect(await renameRoom(actor, { slug, name: ' ' })).toMatchObject({
      ok: false,
      error: 'invalid',
      details: { name: expect.any(String) },
    })
    expect((await storedRoom(slug)).name).toBe('Old')
  })

  it('refuses without an actor, and returns not-found for an unknown room', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Old', slug })
    expect(await renameRoom(null, { slug, name: 'X' })).toEqual({
      ok: false,
      error: 'unauthenticated',
    })
    expect(await renameRoom(actor, { slug: uniqueSlug('gone'), name: 'X' })).toMatchObject({
      ok: false,
      error: 'not-found',
    })
  })
})

describe('deleteRoom', () => {
  it("refuses a member who didn't create the room, and keeps it (0005)", async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Mine', slug })
    const other = (await createMember()).actor
    expect(await deleteRoom(other, { slug })).toEqual({ ok: false, error: 'forbidden' })
    expect(await storedRoom(slug)).toBeDefined()
  })

  it('lets the creator delete, and open overlays hear "not-found"', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Mine', slug })
    const feed = openFeed(slug)
    expect((await feed.next()).event).toBe('snapshot')

    expect(await deleteRoom(actor, { slug })).toEqual({ ok: true })
    expect(await storedRoom(slug)).toBeUndefined()
    expect(await feed.next()).toEqual({ event: 'not-found', data: { slug } })
  })

  it('lets an admin delete any room, and frees the slug (issue 04, Decisions)', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Mine', slug })
    const admin = (await createMember({ role: 'admin' })).actor
    expect(await deleteRoom(admin, { slug })).toEqual({ ok: true })
    expect(await createRoom(actor, { name: 'Again', slug })).toMatchObject({ ok: true })
  })

  it('refuses without an actor, and returns not-found for an unknown room', async () => {
    expect(await deleteRoom(null, { slug: uniqueSlug() })).toEqual({
      ok: false,
      error: 'unauthenticated',
    })
    expect(await deleteRoom(actor, { slug: uniqueSlug('gone') })).toMatchObject({
      ok: false,
      error: 'not-found',
    })
  })
})

describe("Payload's REST API (0038, F9)", () => {
  it('refuses every write to a room, from a member and from an admin', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Locked', slug })
    const { id } = (await storedRoom(slug))!
    for (const role of ['member', 'admin'] as const) {
      const { token } = await createMember({ role })
      const patch = await rest('PATCH', `/rooms/${id}`, {
        token,
        body: { slug: 'moved', name: 'X' },
      })
      expect(patch.status).toBe(403)
      expect((await rest('DELETE', `/rooms/${id}`, { token })).status).toBe(403)
      expect(
        (await rest('POST', '/rooms', { token, body: { slug: uniqueSlug(), name: 'X' } })).status,
      ).toBe(403)
    }
    expect(await storedRoom(slug)).toMatchObject({ slug, name: 'Locked' })
  })

  it('shows rooms to admins only, read-only in /admin', async () => {
    const slug = uniqueSlug()
    await createRoom(actor, { name: 'Seen', slug })
    const query = `/rooms?where[slug][equals]=${slug}`
    const member = await createMember()
    expect((await rest('GET', query, { token: member.token })).status).toBe(403)
    const admin = await createMember({ role: 'admin' })
    const read = await rest('GET', query, { token: admin.token })
    expect(read.status).toBe(200)
    expect(read.body.docs).toHaveLength(1)
  })
})
