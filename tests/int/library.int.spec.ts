import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

import { getPayloadClient } from '@/lib/payload'
import { readSeedData, seed } from '@/seed/seed'

import { createMember, restRaw, restUpload } from './helpers'
import { bigPng, percentSvg, png, scriptSvg, svg, unsizedSvg, viewBoxSvg } from './images'

const LIBRARY_UPLOADS = ['logos', 'marquee-images', 'box-images', 'game-screenshots'] as const

const name = () => `Item ${randomUUID().slice(0, 8)}`

let token: string
beforeAll(async () => {
  // Seeded first, like every file: the games this file creates must never be
  // the oldest, which new rooms start on.
  await seed(await getPayloadClient(), readSeedData().data)
  ;({ token } = await createMember())
})

describe.each(LIBRARY_UPLOADS)('%s (L2, L5)', (collection) => {
  it('a member uploads a PNG, and it records the size without sharp (0052)', async () => {
    const response = await restUpload(`/${collection}`, {
      token,
      file: { name: 'a.png', type: 'image/png', bytes: png(64, 32) },
      data: { name: name() },
    })

    expect(response.status).toBe(201)
    expect(response.body.doc).toMatchObject({ width: 64, height: 32, mimeType: 'image/png' })
  })

  it('a signed-out request is refused', async () => {
    const response = await restUpload(`/${collection}`, {
      file: { name: 'a.png', type: 'image/png', bytes: png(8, 8) },
      data: { name: name() },
    })

    expect(response.status).toBe(403)
  })

  it('an 11 MB upload is refused', async () => {
    const response = await restUpload(`/${collection}`, {
      token,
      file: { name: 'big.png', type: 'image/png', bytes: bigPng(11 * 1024 * 1024) },
      data: { name: name() },
    })

    expect(response.status).toBe(413)
  })
})

it('an SVG is allowed, and its size comes from its attributes (L5)', async () => {
  const response = await restUpload('/logos', {
    token,
    file: { name: 'logo.svg', type: 'image/svg+xml', bytes: svg(120, 136) },
    data: { name: name() },
  })

  expect(response.status).toBe(201)
  expect(response.body.doc).toMatchObject({ width: 120, height: 136, mimeType: 'image/svg+xml' })
})

describe('an image needs a size (issue 09, Decisions)', () => {
  it.each(LIBRARY_UPLOADS)(
    '%s: an SVG with no width, height or viewBox is refused, saying why',
    async (collection) => {
      const response = await restUpload(`/${collection}`, {
        token,
        file: { name: 'unsized.svg', type: 'image/svg+xml', bytes: unsizedSvg() },
        data: { name: name() },
      })

      expect(response.status).toBe(400)
      expect(JSON.stringify(response.body.errors)).toMatch(/width and height, or a viewBox/)
    },
  )

  it('an SVG sized in percent with no viewBox is refused, saying why', async () => {
    const response = await restUpload('/logos', {
      token,
      file: { name: 'percent.svg', type: 'image/svg+xml', bytes: percentSvg() },
      data: { name: name() },
    })

    expect(response.status).toBe(400)
    expect(JSON.stringify(response.body.errors)).toMatch(/width and height, or a viewBox/)
  })

  it('an SVG sized by its viewBox is accepted', async () => {
    const response = await restUpload('/marquee-images', {
      token,
      file: { name: 'm.svg', type: 'image/svg+xml', bytes: viewBoxSvg(700, 540) },
      data: { name: name() },
    })

    expect(response.status).toBe(201)
    expect(response.body.doc).toMatchObject({ width: 700, height: 540 })
  })
})

it('a game needs a screenshot (L1)', async () => {
  const payload = await getPayloadClient()
  await expect(
    payload.create({
      collection: 'games',
      data: {
        name: 'No Screenshot',
        shortCode: `ns-${randomUUID().slice(0, 6)}`,
        hudLayout: { playersTop: 0, playersGap: 400, titleTop: 0, logoTop: 922 },
      },
    } as never),
  ).rejects.toThrow(/screenshot/i)
})

describe('the seed (issue 09, Decisions)', () => {
  const game = (shortCode: string) => ({
    name: `Game ${shortCode}`,
    shortCode,
    hudLayout: { playersTop: 0, playersGap: 400, titleTop: 0, logoTop: 922 },
  })

  it("uploads a game's screenshot from the assets folder", async () => {
    const payload = await getPayloadClient()
    const shortCode = `sa-${randomUUID().slice(0, 6)}`
    const assets = fs.mkdtempSync(path.join(os.tmpdir(), 'seed-assets-'))
    fs.mkdirSync(path.join(assets, 'screenshots'))
    fs.writeFileSync(path.join(assets, 'screenshots', `${shortCode}.png`), png(320, 180))

    expect(
      await seed(payload, { games: [game(shortCode)], themes: [], logos: [] }, assets),
    ).toEqual([`game ${shortCode}`])

    const [created] = (
      await payload.find({ collection: 'games', where: { shortCode: { equals: shortCode } } })
    ).docs
    expect(created.screenshot).toMatchObject({ width: 320, height: 180 })
  })

  it('uploads a logo from the assets folder, PNG or SVG, once', async () => {
    const payload = await getPayloadClient()
    const name = `logo-${randomUUID().slice(0, 6)}`
    const assets = fs.mkdtempSync(path.join(os.tmpdir(), 'seed-assets-'))
    fs.mkdirSync(path.join(assets, 'logos'))
    fs.writeFileSync(path.join(assets, 'logos', `${name}.svg`), svg(120, 136))
    const data = { games: [], themes: [], logos: [name] }

    expect(await seed(payload, data, assets)).toEqual([`logo ${name}`])
    expect(await seed(payload, data, assets)).toEqual([])

    const found = await payload.find({ collection: 'logos', where: { name: { equals: name } } })
    expect(found.docs).toHaveLength(1)
    expect(found.docs[0]).toMatchObject({ mimeType: 'image/svg+xml', width: 120, height: 136 })
  })

  it('uses a gray 120×136 logo when the assets folder has none, and says so', async () => {
    const payload = await getPayloadClient()
    const name = `logo-${randomUUID().slice(0, 6)}`

    expect(await seed(payload, { games: [], themes: [], logos: [name] }, os.tmpdir())).toEqual([
      `logo ${name} (gray stand-in)`,
    ])

    const [created] = (
      await payload.find({ collection: 'logos', where: { name: { equals: name } } })
    ).docs
    expect(created).toMatchObject({ mimeType: 'image/png', width: 120, height: 136 })
  })

  it("uploads a theme's marquee and box images and links them, with its main logo (issue 10)", async () => {
    const payload = await getPayloadClient()
    const id = randomUUID().slice(0, 6)
    const assets = fs.mkdtempSync(path.join(os.tmpdir(), 'seed-assets-'))
    fs.mkdirSync(path.join(assets, 'marquee'))
    fs.writeFileSync(path.join(assets, 'marquee', `m2-${id}.png`), png(800, 1080))
    const bijatyki = readSeedData().data.themes[0]
    const theme = {
      ...bijatyki,
      name: `theme-${id}`,
      mainLogo: `logo-${id}`,
      marquee: [`m2-${id}`, `m1-${id}`],
      boxes: { style: 'images' as const, p1: `p1-${id}`, p2: `p2-${id}`, title: `t-${id}` },
    }
    const data = {
      games: [],
      themes: [theme],
      logos: [`logo-${id}`],
      marqueeImages: [`m1-${id}`, `m2-${id}`],
      boxImages: [`p1-${id}`, `p2-${id}`, `t-${id}`],
    }

    expect(await seed(payload, data, assets)).toEqual([
      `logo logo-${id} (gray stand-in)`,
      `marquee image m1-${id} (gray stand-in)`,
      `marquee image m2-${id}`,
      `box image p1-${id} (gray stand-in)`,
      `box image p2-${id} (gray stand-in)`,
      `box image t-${id} (gray stand-in)`,
      `theme theme-${id}`,
    ])

    const [created] = (
      await payload.find({ collection: 'themes', where: { name: { equals: theme.name } } })
    ).docs
    expect(created.mainLogo).toMatchObject({ name: `logo-${id}` })
    expect(created.marquee).toMatchObject([
      { name: `m2-${id}`, width: 800, height: 1080 },
      { name: `m1-${id}`, height: 1080 },
    ])
    expect(created.boxes).toMatchObject({
      style: 'images',
      p1Image: { name: `p1-${id}` },
      p2Image: { name: `p2-${id}` },
      titleImage: { name: `t-${id}` },
    })
  })

  it('refuses a theme that names an image the seed data does not list', async () => {
    const payload = await getPayloadClient()
    const theme = {
      ...readSeedData().data.themes[0],
      name: `t-${randomUUID()}`,
      mainLogo: undefined,
      marquee: ['nope'],
    }
    await expect(
      seed(payload, { games: [], themes: [theme], logos: [] }, os.tmpdir()),
    ).rejects.toThrow(`Theme ${theme.name}: no marquee image named "nope" in the seed data`)
  })

  it('uses a gray 1920×1080 screenshot when the assets folder has none, and says so', async () => {
    const payload = await getPayloadClient()
    const shortCode = `sb-${randomUUID().slice(0, 6)}`

    expect(
      await seed(payload, { games: [game(shortCode)], themes: [], logos: [] }, os.tmpdir()),
    ).toEqual([`game ${shortCode} (gray stand-in screenshot)`])

    const [created] = (
      await payload.find({ collection: 'games', where: { shortCode: { equals: shortCode } } })
    ).docs
    expect(created.screenshot).toMatchObject({ width: 1920, height: 1080 })
  })
})

it.each(LIBRARY_UPLOADS)(
  '%s: an SVG with a script is refused (L6, 0021)',
  // Payload refuses it since 3.90; this pins that across upgrades, under our
  // own sandbox header.
  async (collection) => {
    const response = await restUpload(`/${collection}`, {
      token,
      file: { name: 'evil.svg', type: 'image/svg+xml', bytes: scriptSvg() },
      data: { name: name() },
    })

    expect(response.status).toBe(400)
    expect(JSON.stringify(response.body.errors)).toMatch(/harmful content/)
  },
)

describe('uploaded files are served sandboxed (L6, 0021)', () => {
  it.each([
    ['an SVG', 'logo.svg', 'image/svg+xml', svg(120, 136)],
    ['a PNG', 'logo.png', 'image/png', png(8, 8)],
  ])('%s has both headers', async (_, fileName, type, bytes) => {
    for (const collection of LIBRARY_UPLOADS) {
      const uploaded = await restUpload(`/${collection}`, {
        token,
        file: { name: fileName, type, bytes },
        data: { name: name() },
      })

      const response = await restRaw(`/${collection}/file/${uploaded.body.doc.filename}`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-security-policy')).toBe('sandbox')
      expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    }
  })
})
