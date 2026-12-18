import { beforeAll, describe, expect, it } from 'vitest'

import { getPayloadClient } from '@/lib/payload'
import { readSeedData, seed } from '@/seed/seed'

import { createMember, rest, uniqueSlug, uploadImage } from './helpers'

let token: string
let marquee: number

async function themeNamed(name: string) {
  const payload = await getPayloadClient()
  return (await payload.find({ collection: 'themes', where: { name: { equals: name } }, depth: 0 }))
    .docs[0]
}

/** A theme of this test's own: bijatyki's colors and texts, one marquee image. */
async function newTheme() {
  const payload = await getPayloadClient()
  const bijatyki = await themeNamed('bijatyki')
  return payload.create({
    collection: 'themes',
    data: {
      name: uniqueSlug('theme'),
      colors: bijatyki.colors,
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
  ;({ token } = await createMember())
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

    expect((await rest('PATCH', `/themes/${theme.id}`, { token, body: { name: renamed } })).status).toBe(200)
    expect((await rest('DELETE', `/themes/${theme.id}`, { token })).status).toBe(200)
    expect(await themeNamed(renamed)).toBeUndefined()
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
