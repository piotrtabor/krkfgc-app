import fs from 'node:fs'
import path from 'node:path'

import type { Payload } from 'payload'
import { z } from 'zod'

import { ThemeColors } from '@/themes/colors'
import { DEFAULT_OVERLAY_TEXTS, OverlayTexts, Tip } from '@/themes/texts'

import { grayPng } from './grayPng'

const SeedData = z.object({
  games: z.array(
    z.object({
      name: z.string(),
      shortCode: z.string(),
      hudLayout: z.object({
        playersTop: z.number(),
        playersGap: z.number(),
        titleTop: z.number(),
        logoTop: z.number(),
      }),
    }),
  ),
  themes: z.array(
    z.object({
      name: z.string(),
      colors: ThemeColors,
      overlayTexts: OverlayTexts.default(DEFAULT_OVERLAY_TEXTS),
      // Optional like the texts: a theme without tips gets none (the overlay hides them).
      tips: z.array(Tip).default([]),
      // Images by name, from the lists below; optional, so a seed file
      // written before issue 10 still reads (the bundled logo, no marquee,
      // built-in boxes).
      mainLogo: z.string().optional(),
      marquee: z.array(z.string()).default([]),
      boxes: z
        .discriminatedUnion('style', [
          z.object({ style: z.literal('builtIn') }),
          z.object({
            style: z.literal('images'),
            p1: z.string(),
            p2: z.string(),
            title: z.string(),
          }),
        ])
        .default({ style: 'builtIn' }),
    }),
  ),
  // Logo names; each one's image is `assets/logos/<name>.png` or `.svg`.
  // Optional, so a local seed file written before issue 09 still reads.
  logos: z.array(z.string()).default([]),
  // Marquee image names, from `assets/marquee/`, and box image names, from
  // `assets/boxes/` (issue 10).
  marqueeImages: z.array(z.string()).default([]),
  boxImages: z.array(z.string()).default([]),
})
export type SeedData = z.input<typeof SeedData>

const SEED_DIR = path.resolve(process.cwd(), 'seed')

/**
 * Reads `seed/seed-data.local.json` (gitignored, real content) if it exists,
 * otherwise `seed/seed-data.example.json` (placeholders) (0027).
 */
export function readSeedData(seedDir = SEED_DIR): {
  file: string
  data: SeedData
} {
  const local = path.join(seedDir, 'seed-data.local.json')
  const file = fs.existsSync(local) ? local : path.join(seedDir, 'seed-data.example.json')
  return { file, data: SeedData.parse(JSON.parse(fs.readFileSync(file, 'utf8'))) }
}

/**
 * Creates the games and themes that don't exist yet. Existing ones are left
 * alone, so running the seed again never overwrites edits made in /admin.
 */
export async function seed(
  payload: Payload,
  data: SeedData,
  assetsDir = path.join(SEED_DIR, 'assets'),
) {
  const created: string[] = []
  const { games, themes, logos, marqueeImages, boxImages } = SeedData.parse(data)

  for (const game of games) {
    const found = await payload.count({
      collection: 'games',
      where: { shortCode: { equals: game.shortCode } },
    })
    if (found.totalDocs === 0) {
      const { file, standIn } = screenshotFile(assetsDir, game.shortCode)
      const screenshot = await payload.create({
        collection: 'game-screenshots',
        data: { name: game.name },
        file,
      })
      await payload.create({ collection: 'games', data: { ...game, screenshot: screenshot.id } })
      created.push(`game ${game.shortCode}${standIn ? ' (gray stand-in screenshot)' : ''}`)
    }
  }

  // The library first: themes link to it by name.
  const libraries = [
    { collection: 'logos', label: 'logo', names: logos, folder: 'logos', standIn: [120, 136] },
    {
      collection: 'marquee-images',
      label: 'marquee image',
      names: marqueeImages,
      folder: 'marquee',
      standIn: [640, 1080],
    },
    {
      collection: 'box-images',
      label: 'box image',
      names: boxImages,
      folder: 'boxes',
      standIn: [500, 50],
    },
  ] as const
  const ids: Record<(typeof libraries)[number]['label'], Map<string, number>> = {
    logo: new Map(),
    'marquee image': new Map(),
    'box image': new Map(),
  }
  for (const { collection, label, names, folder, standIn: size } of libraries) {
    for (const name of names) {
      const found = await payload.find({
        collection,
        where: { name: { equals: name } },
        limit: 1,
        depth: 0,
      })
      let id = found.docs[0]?.id
      if (id === undefined) {
        const { file, standIn } = assetFile(assetsDir, folder, name, size)
        id = (await payload.create({ collection, data: { name }, file })).id
        created.push(`${label} ${name}${standIn ? ' (gray stand-in)' : ''}`)
      }
      ids[label].set(name, id)
    }
  }

  for (const theme of themes) {
    const found = await payload.count({
      collection: 'themes',
      where: { name: { equals: theme.name } },
    })
    if (found.totalDocs > 0) continue
    const link = (label: keyof typeof ids, name: string) => {
      const id = ids[label].get(name)
      if (id === undefined) {
        throw new Error(`Theme ${theme.name}: no ${label} named "${name}" in the seed data`)
      }
      return id
    }
    const { mainLogo, marquee, boxes, tips, ...values } = theme
    await payload.create({
      collection: 'themes',
      data: {
        ...values,
        tips: tips.map((text) => ({ text })),
        mainLogo: mainLogo === undefined ? null : link('logo', mainLogo),
        marquee: marquee.map((name) => link('marquee image', name)),
        boxes:
          boxes.style === 'images'
            ? {
                style: 'images',
                p1Image: link('box image', boxes.p1),
                p2Image: link('box image', boxes.p2),
                titleImage: link('box image', boxes.title),
              }
            : { style: 'builtIn' },
      },
    })
    created.push(`theme ${theme.name}`)
  }

  return created
}

const TYPES = [
  ['png', 'image/png'],
  ['svg', 'image/svg+xml'],
  ['jpg', 'image/jpeg'],
  ['webp', 'image/webp'],
] as const

/**
 * `assets/<folder>/<name>.<png|svg|jpg|webp>` from the gitignored seed
 * assets (0027), or a gray stand-in of the given size. `standIn` goes in the
 * seed's output, so a missing or misnamed file shows in the logs (at the
 * cutover, issue 15) instead of on stream.
 */
function assetFile(
  assetsDir: string,
  folder: string,
  name: string,
  [width, height]: readonly [number, number],
) {
  for (const [ext, mimetype] of TYPES) {
    const file = path.join(assetsDir, folder, `${name}.${ext}`)
    if (fs.existsSync(file)) {
      const data = fs.readFileSync(file)
      return { file: { name: `${name}.${ext}`, data, mimetype, size: data.length }, standIn: false }
    }
  }
  const data = Buffer.from(grayPng(width, height))
  return {
    file: { name: `${name}.png`, data, mimetype: 'image/png', size: data.length },
    standIn: true,
  }
}

/**
 * `assets/screenshots/<shortCode>.png` from the gitignored seed assets
 * (0027), or a gray 1920×1080 stand-in when it isn't there (`standIn`).
 */
function screenshotFile(assetsDir: string, shortCode: string) {
  const name = `${shortCode}.png`
  const file = path.join(assetsDir, 'screenshots', name)
  const standIn = !fs.existsSync(file)
  const data = standIn ? Buffer.from(grayPng(1920, 1080)) : fs.readFileSync(file)
  return { file: { name, data, mimetype: 'image/png', size: data.length }, standIn }
}

type MemberSeed = { email: string; password: string; displayName: string; role?: 'admin' }

/**
 * The account end-to-end tests sign in with, named by `E2E_MEMBER_EMAIL`
 * and `E2E_MEMBER_PASSWORD`. Null unless both are set: they belong in a
 * local `.env` and in CI, never in production.
 */
export function e2eMemberFromEnv(env: Record<string, string | undefined>): MemberSeed | null {
  const email = env.E2E_MEMBER_EMAIL
  const password = env.E2E_MEMBER_PASSWORD
  if (!email || !password) return null
  return { email, password, displayName: 'E2E member' }
}

/** The admin the end-to-end tests invite members with, in the same way. */
export function e2eAdminFromEnv(env: Record<string, string | undefined>): MemberSeed | null {
  const email = env.E2E_ADMIN_EMAIL
  const password = env.E2E_ADMIN_PASSWORD
  if (!email || !password) return null
  return { email, password, displayName: 'E2E admin', role: 'admin' }
}

/** Creates the member unless the email is taken; true if it did. */
export async function ensureMember(payload: Payload, member: MemberSeed) {
  const found = await payload.count({
    collection: 'users',
    where: { email: { equals: member.email } },
  })
  if (found.totalDocs > 0) return false
  await payload.create({ collection: 'users', data: { role: 'member', ...member } })
  return true
}
