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
    }),
  ),
  // Logo names; each one's image is `assets/logos/<name>.png` or `.svg`.
  // Optional, so a local seed file written before issue 09 still reads.
  logos: z.array(z.string()).default([]),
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
  const { games, themes, logos } = SeedData.parse(data)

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

  for (const theme of themes) {
    const found = await payload.count({
      collection: 'themes',
      where: { name: { equals: theme.name } },
    })
    if (found.totalDocs === 0) {
      await payload.create({
        collection: 'themes',
        data: {
          ...theme,
          tips: theme.tips.map((text) => ({ text })),
          boxes: { style: 'builtIn' },
        },
      })
      created.push(`theme ${theme.name}`)
    }
  }

  for (const name of logos) {
    const found = await payload.count({ collection: 'logos', where: { name: { equals: name } } })
    if (found.totalDocs === 0) {
      const { file, standIn } = logoFile(assetsDir, name)
      await payload.create({ collection: 'logos', data: { name }, file })
      created.push(`logo ${name}${standIn ? ' (gray stand-in)' : ''}`)
    }
  }

  return created
}

/**
 * `assets/logos/<name>.png` or `.svg` from the gitignored seed assets
 * (0027), or a gray stand-in the size of the scoreboard's logo box.
 * `standIn` goes in the seed's output, so a missing or misnamed file shows
 * in the logs (at the cutover, issue 15) instead of on stream.
 */
function logoFile(assetsDir: string, name: string) {
  for (const [ext, mimetype] of [
    ['png', 'image/png'],
    ['svg', 'image/svg+xml'],
  ]) {
    const file = path.join(assetsDir, 'logos', `${name}.${ext}`)
    if (fs.existsSync(file)) {
      const data = fs.readFileSync(file)
      return { file: { name: `${name}.${ext}`, data, mimetype, size: data.length }, standIn: false }
    }
  }
  const data = Buffer.from(grayPng(120, 136))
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

type MemberSeed = { email: string; password: string; displayName: string }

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

/** Creates the member unless the email is taken; true if it did. */
export async function ensureMember(payload: Payload, member: MemberSeed) {
  const found = await payload.count({
    collection: 'users',
    where: { email: { equals: member.email } },
  })
  if (found.totalDocs > 0) return false
  await payload.create({ collection: 'users', data: { ...member, role: 'member' } })
  return true
}
