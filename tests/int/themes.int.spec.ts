import { beforeAll, describe, expect, it } from 'vitest'

import type { Actor } from '@/access/actor'
import { getPayloadClient } from '@/lib/payload'
import type { Theme } from '@/payload-types'
import { createRoom, loadTheme, saveAsTheme, saveCustomization } from '@/rooms/commands'
import { customizationFromRoom } from '@/rooms/customization'
import { readSeedData, seed } from '@/seed/seed'

import { createMember, rest, uniqueSlug, uploadImage } from './helpers'

let actor: Actor
let token: string
let marquee: number

async function themeNamed(name: string) {
  const payload = await getPayloadClient()
  return (await payload.find({ collection: 'themes', where: { name: { equals: name } }, depth: 0 }))
    .docs[0]
}

/** A theme of this test's own: bijatyki's colors and texts, one marquee image. */
async function newTheme({ colors = {} }: { colors?: Partial<Theme['colors']> } = {}) {
  const payload = await getPayloadClient()
  const bijatyki = await themeNamed('bijatyki')
  return payload.create({
    collection: 'themes',
    data: {
      name: uniqueSlug('theme'),
      colors: { ...bijatyki.colors, ...colors },
      overlayTexts: bijatyki.overlayTexts,
      tips: [{ text: 'A tip' }],
      marquee: [marquee],
      boxes: { style: 'builtIn' },
    },
  })
}

beforeAll(async () => {
  const payload = await getPayloadClient()
  await seed(payload, readSeedData().data)
  ;({ actor, token } = await createMember())
  marquee = (await uploadImage('marquee-images', token)).id
})

describe('Themes in /admin', () => {
  it('refuses to delete a seeded theme (T2)', async () => {
    const bijatyki = await themeNamed('bijatyki')

    const response = await rest('DELETE', `/themes/${bijatyki.id}`, { token })

    expect(response.status).toBe(409)
    expect(JSON.stringify(response.body)).toContain(
      "bijatyki is a seeded theme, so it can't be deleted",
    )
    expect(await themeNamed('bijatyki')).toBeDefined()
  })

  it("refuses to rename a seeded theme, whose name is how it's recognized (issue 11, Decisions)", async () => {
    const krashout = await themeNamed('krashout')

    const response = await rest('PATCH', `/themes/${krashout.id}`, {
      token,
      body: { name: 'krashout old' },
    })

    expect(response.status).toBe(400)
    expect(JSON.stringify(response.body)).toContain(
      "krashout is a seeded theme, so its name can't change",
    )
    expect(await themeNamed('krashout')).toBeDefined()
  })

  it('deletes and renames a theme that is not seeded (T1)', async () => {
    const theme = await newTheme()
    const renamed = uniqueSlug('renamed')

    expect(
      (await rest('PATCH', `/themes/${theme.id}`, { token, body: { name: renamed } })).status,
    ).toBe(200)
    expect((await rest('DELETE', `/themes/${theme.id}`, { token })).status).toBe(200)
    expect(await themeNamed(renamed)).toBeUndefined()
  })

  it("holds a theme's name to Save as theme's rule: trimmed, at most 64 characters (T3)", async () => {
    const theme = await newTheme()
    const name = uniqueSlug('trimmed')

    const tooLong = await rest('PATCH', `/themes/${theme.id}`, {
      token,
      body: { name: 'x'.repeat(65) },
    })
    expect(tooLong.status).toBe(400)
    expect(JSON.stringify(tooLong.body)).toContain('A theme name is at most 64 characters')

    const spaced = await rest('PATCH', `/themes/${theme.id}`, {
      token,
      body: { name: ` ${name} ` },
    })
    expect(spaced.status).toBe(200)
    expect(spaced.body.doc.name).toBe(name)
  })

  // The customize page's messages: see customization.int.spec.ts (T3).
  it.each([
    ['an invalid color', { colors: { text: 'red' } }, 'Use a hex color like #1e75bb'],
    ['no marquee image', { marquee: [] }, 'Pick at least one marquee image'],
    [
      'box images with one missing',
      { boxes: { style: 'images', p1Image: null, p2Image: null, titleImage: null } },
      'Pick a P1 box image',
    ],
  ])('refuses %s with the message customization shows (T3)', async (_, change, message) => {
    const theme = await newTheme()

    const response = await rest('PATCH', `/themes/${theme.id}`, { token, body: change })

    expect(response.status).toBe(400)
    expect(JSON.stringify(response.body)).toContain(message)
  })
})

async function storedRoom(slug: string) {
  const payload = await getPayloadClient()
  return (await payload.find({ collection: 'rooms', where: { slug: { equals: slug } }, depth: 0 }))
    .docs[0]
}

/** A new room, and a valid customization save of it as it stands. */
async function newRoom() {
  const slug = uniqueSlug()
  await createRoom(actor, { name: 'Themes', slug })
  const room = await storedRoom(slug)
  const draft = { ...customizationFromRoom(room), marquee: [marquee] }
  return { slug, draft }
}

describe('loadTheme', () => {
  it("gives the theme's values for the draft; after Save, editing the theme leaves the room alone (C5)", async () => {
    const theme = await newTheme({ colors: { text: '#abcdef' } })
    const { slug, draft } = await newRoom()

    const loaded = await loadTheme(actor, { name: theme.name })
    expect(loaded).toMatchObject({
      ok: true,
      themeName: theme.name,
      values: { colors: { text: '#abcdef' }, marquee: [marquee], tips: ['A tip'] },
    })
    if (!loaded.ok) return
    const saved = await saveCustomization(actor, slug, {
      ...draft,
      ...loaded.values,
      themeName: loaded.themeName,
    })
    expect(saved.ok).toBe(true)
    const payload = await getPayloadClient()
    await payload.update({
      collection: 'themes',
      id: theme.id,
      data: { colors: { ...theme.colors, text: '#000000' } },
    })

    const room = await storedRoom(slug)
    expect(room.colors.text).toBe('#abcdef')
    expect(room.themeName).toBe(theme.name)
  })

  it('refuses an input that is not a name', async () => {
    expect(await loadTheme(actor, { name: 42 })).toMatchObject({ ok: false, error: 'invalid' })
  })

  it('answers not-found for a theme that does not exist', async () => {
    expect(await loadTheme(actor, { name: uniqueSlug('missing') })).toEqual({
      ok: false,
      error: 'not-found',
    })
  })

  it('needs a member', async () => {
    const theme = await newTheme()
    expect(await loadTheme(null, { name: theme.name })).toEqual({
      ok: false,
      error: 'unauthenticated',
    })
  })
})

describe('saveAsTheme', () => {
  it("saves the room's last save as a new theme that another room can load (C6)", async () => {
    const { slug, draft } = await newRoom()
    await saveCustomization(actor, slug, { ...draft, colors: { ...draft.colors, text: '#fedcba' } })
    const name = uniqueSlug('saved')

    expect(await saveAsTheme(actor, slug, { name, overwrite: false })).toEqual({
      ok: true,
      themeName: name,
    })

    expect((await storedRoom(slug)).themeName).toBe(name)
    const other = await newRoom()
    const loaded = await loadTheme(actor, { name })
    if (!loaded.ok) throw new Error(loaded.error)
    await saveCustomization(actor, other.slug, {
      ...other.draft,
      ...loaded.values,
      themeName: loaded.themeName,
    })
    expect((await storedRoom(other.slug)).colors.text).toBe('#fedcba')
  })

  it('answers name-taken for an existing name without overwrite, and changes nothing', async () => {
    const theme = await newTheme({ colors: { text: '#111111' } })
    const { slug } = await newRoom()

    expect(await saveAsTheme(actor, slug, { name: theme.name, overwrite: false })).toEqual({
      ok: false,
      error: 'name-taken',
      details: { name: `There is already a theme named ${theme.name}` },
    })

    expect((await themeNamed(theme.name)).colors.text).toBe('#111111')
  })

  it('saves one theme when two rooms take the same new name at once', async () => {
    const [a, b] = await Promise.all([newRoom(), newRoom()])
    const name = uniqueSlug('race')

    const results = await Promise.all(
      [a, b].map((room) => saveAsTheme(actor, room.slug, { name, overwrite: false })),
    )

    expect(results.map((result) => result.ok).sort()).toEqual([false, true])
    expect(results.find((result) => !result.ok)).toMatchObject({ error: 'name-taken' })
  })

  it('overwrites an existing theme when asked, keeping its name', async () => {
    const theme = await newTheme({ colors: { text: '#111111' } })
    const { slug, draft } = await newRoom()
    await saveCustomization(actor, slug, { ...draft, colors: { ...draft.colors, text: '#222222' } })

    const result = await saveAsTheme(actor, slug, { name: theme.name, overwrite: true })

    expect(result.ok).toBe(true)
    expect((await themeNamed(theme.name)).colors.text).toBe('#222222')
    expect((await storedRoom(slug)).themeName).toBe(theme.name)
  })

  it('refuses a room whose last save is no complete theme, saying why', async () => {
    const { slug } = await newRoom()
    const payload = await getPayloadClient()
    const room = await storedRoom(slug)
    await payload.update({ collection: 'rooms', id: room.id, data: { marquee: [] } })

    expect(
      await saveAsTheme(actor, slug, { name: uniqueSlug('incomplete'), overwrite: false }),
    ).toEqual({
      ok: false,
      error: 'invalid',
      details: {
        form: "This room's last save isn't a complete theme: Pick at least one marquee image. Fix it here and save first.",
      },
    })
  })

  it('refuses an empty name', async () => {
    const { slug } = await newRoom()
    expect(await saveAsTheme(actor, slug, { name: '  ', overwrite: false })).toEqual({
      ok: false,
      error: 'invalid',
      details: { name: 'Name the theme' },
    })
  })

  it('needs a member', async () => {
    const { slug } = await newRoom()
    expect(await saveAsTheme(null, slug, { name: 'x', overwrite: false })).toEqual({
      ok: false,
      error: 'unauthenticated',
    })
  })
})
