import fs from 'node:fs'
import path from 'node:path'

import type { Payload } from 'payload'
import { z } from 'zod'

import { ThemeColours } from '@/themes/colours'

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
  themes: z.array(z.object({ name: z.string(), colours: ThemeColours })),
})
export type SeedData = z.infer<typeof SeedData>

/**
 * Reads `seed/seed-data.local.json` (gitignored, real content) if it exists,
 * otherwise `seed/seed-data.example.json` (placeholders) (0027).
 */
export function readSeedData(seedDir = path.resolve(process.cwd(), 'seed')): {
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
export async function seed(payload: Payload, data: SeedData) {
  const created: string[] = []

  for (const game of data.games) {
    const found = await payload.count({
      collection: 'games',
      where: { shortCode: { equals: game.shortCode } },
    })
    if (found.totalDocs === 0) {
      await payload.create({ collection: 'games', data: game })
      created.push(`game ${game.shortCode}`)
    }
  }

  for (const theme of data.themes) {
    const found = await payload.count({
      collection: 'themes',
      where: { name: { equals: theme.name } },
    })
    if (found.totalDocs === 0) {
      await payload.create({ collection: 'themes', data: theme })
      created.push(`theme ${theme.name}`)
    }
  }

  return created
}
