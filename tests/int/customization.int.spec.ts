import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import type { Actor } from '@/access/actor'
import { getPayloadClient } from '@/lib/payload'
import { relationId } from '@/lib/relationId'
import type { Room } from '@/payload-types'
import { type FeedMessage, openRoomFeed } from '@/realtime/broadcast'
import { createRoom, saveCustomization, saveScoreboard } from '@/rooms/commands'
import type { Snapshot } from '@/rooms/snapshot'
import { readSeedData, seed } from '@/seed/seed'

import { createMember, readEvents, uniqueSlug, uploadImage } from './helpers'

let actor: Actor
let token: string
let marquee: number

async function storedRoom(slug: string): Promise<Room> {
  const payload = await getPayloadClient()
  return (await payload.find({ collection: 'rooms', where: { slug: { equals: slug } }, depth: 0 }))
    .docs[0]
}

/** A new room, and a valid customization save of it as it stands, plus one marquee image. */
async function newRoom() {
  const slug = uniqueSlug()
  await createRoom(actor, { name: 'Customize', slug })
  const room = await storedRoom(slug)
  const input = {
    themeName: room.themeName,
    colors: { ...room.colors },
    overlayTexts: { ...room.overlayTexts },
    tips: (room.tips ?? []).map((tip) => tip.text),
    mainLogo: null as number | null,
    marquee: [marquee],
    boxes: { style: 'builtIn', p1Image: null, p2Image: null, titleImage: null } as Record<
      string,
      unknown
    >,
    resolution: '1080',
    games: (room.roomSettings?.games ?? []).map(relationId),
    logos: (room.roomSettings?.logos ?? []).map(relationId),
    titlePresets: (room.roomSettings?.titlePresets ?? []).map((preset) => preset.text),
  }
  return { slug, room, input }
}

const open: (() => Promise<void>)[] = []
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

beforeAll(async () => {
  const payload = await getPayloadClient()
  await seed(payload, readSeedData().data)
  ;({ actor, token } = await createMember())
  marquee = (await uploadImage('marquee-images', token)).id
})

afterEach(async () => {
  await Promise.all(open.splice(0).map((close) => close()))
})

describe('saveCustomization', () => {
  it('saves the theme copy and the room settings, then sends overlays the new look (C1, C2, C3)', async () => {
    const { slug, input } = await newRoom()
    const feed = openFeed(slug)
    await feed.next() // the snapshot on connect
    const logo = await uploadImage('logos', token)

    const result = await saveCustomization(actor, slug, {
      ...input,
      colors: { ...input.colors, breakGradientTop: '#123456' },
      mainLogo: logo.id,
      resolution: '720',
      titlePresets: ['Top 8', ' Grand Finals '],
    })

    expect(result).toMatchObject({ ok: true })
    const room = await storedRoom(slug)
    expect(room.colors.breakGradientTop).toBe('#123456')
    expect(room.mainLogo).toBe(logo.id)
    expect(room.marquee).toEqual([marquee])
    expect(room.roomSettings?.resolution).toBe('720')
    expect(room.roomSettings?.titlePresets?.map((preset) => preset.text)).toEqual([
      'Top 8',
      'Grand Finals',
    ])
    expect(room.customizationSavedBy).toBe(actor.userId)
    expect(room.customizationSavedAt).toBeTruthy()

    // The feed's read populates the images (seam 4).
    const { snapshot } = (await feed.next()).data as FeedMessage<Snapshot>
    expect(snapshot.colors.breakGradientTop).toBe('#123456')
    expect(snapshot.break.mainLogo?.url).toMatch(new RegExp(`^${logo.url}\\?v=\\d+$`))
    expect(snapshot.break.marquee).toHaveLength(1)
  })

  it('refuses a color that carries CSS, naming the field, and changes nothing (C4, 0021)', async () => {
    const { slug, room, input } = await newRoom()

    const result = await saveCustomization(actor, slug, {
      ...input,
      colors: { ...input.colors, text: 'red; background:url(x)' },
    })

    expect(result).toEqual({
      ok: false,
      error: 'invalid',
      details: { 'colors.text': 'Use a hex color like #1e75bb' },
    })
    expect((await storedRoom(slug)).colors.text).toBe(room.colors.text)
  })

  it('refuses to drop the game on the scoreboard from the offered games (issue 10, Decisions)', async () => {
    const { slug, room, input } = await newRoom()
    const shown = relationId(room.liveScoreboard.game)
    const payload = await getPayloadClient()
    const game = await payload.findByID({ collection: 'games', id: shown })

    const result = await saveCustomization(actor, slug, {
      ...input,
      games: input.games.filter((id) => id !== shown),
    })

    expect(result).toEqual({
      ok: false,
      error: 'invalid',
      details: {
        games: `${game.name} is on the scoreboard now. Switch the game on the dashboard first.`,
      },
    })
  })

  it('refuses an empty list of games', async () => {
    const { slug, input } = await newRoom()
    const result = await saveCustomization(actor, slug, { ...input, games: [] })
    expect(result).toMatchObject({
      ok: false,
      details: { games: 'Offer at least one game' },
    })
  })

  it('switches the scoreboard to "No logo" when the shown logo stops being offered (issue 09)', async () => {
    const logo = await uploadImage('logos', token)
    const { slug, input } = await newRoom()
    const created = await storedRoom(slug)
    const shown = created.liveScoreboard.logo
    expect(shown).not.toBeNull()
    await saveScoreboard(actor, slug, {
      game: relationId(created.liveScoreboard.game!),
      logo: relationId(shown!),
      title: 'Grand Final',
      p1Name: 'Ada',
      p2Name: 'Bob',
      p1Score: 2,
      p2Score: 1,
    })
    const before = await storedRoom(slug)

    const result = await saveCustomization(actor, slug, {
      ...input,
      logos: [logo.id],
    })

    expect(result).toMatchObject({ ok: true })
    const room = await storedRoom(slug)
    expect(room.liveScoreboard.logo).toBeNull()
    // The rest of the scoreboard stays as it was.
    expect(room.liveScoreboard).toMatchObject({
      game: before.liveScoreboard.game,
      title: 'Grand Final',
      p1Name: 'Ada',
      p2Name: 'Bob',
      p1Score: 2,
      p2Score: 1,
    })
  })

  it('refuses without an actor, and returns not-found for an unknown room', async () => {
    const { input } = await newRoom()
    expect(await saveCustomization(null, 'nope', input)).toEqual({
      ok: false,
      error: 'unauthenticated',
    })
    expect(await saveCustomization(actor, uniqueSlug('missing'), input)).toEqual({
      ok: false,
      error: 'not-found',
    })
  })
})
