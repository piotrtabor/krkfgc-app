import type { Payload } from 'payload'

import { readSeedData, seed, type SeedData } from './seed'

type AdminSeed = { email: string; password: string; displayName: string }

/** The first admin named by `FIRST_ADMIN_EMAIL` and `FIRST_ADMIN_PASSWORD`; null unless both are set. */
export function firstAdminFromEnv(env: Record<string, string | undefined>): AdminSeed | null {
  const email = env.FIRST_ADMIN_EMAIL
  const password = env.FIRST_ADMIN_PASSWORD
  if (!email || !password) return null
  return { email, password, displayName: 'Admin' }
}

/**
 * Creates the admin only while there are no users at all. Production never
 * shows /admin's create-first-user form, which the first stranger to find a
 * new hostname could fill in (issue 03, 0056).
 */
export async function seedFirstAdmin(payload: Payload, admin: AdminSeed) {
  const { totalDocs } = await payload.count({ collection: 'users' })
  if (totalDocs > 0) return false
  await payload.create({ collection: 'users', data: { ...admin, role: 'admin' } })
  return true
}

/**
 * Seeds games and themes only into an empty library, so a game deleted in
 * /admin never comes back on the next restart (P5, issue 03).
 */
export async function seedLibraryIfEmpty(payload: Payload, data: SeedData) {
  const { totalDocs } = await payload.count({ collection: 'games' })
  if (totalDocs > 0) return []
  return seed(payload, data)
}

/** Runs from Payload's `onInit` in production, after the migrations. */
export async function seedOnStartup(payload: Payload, env: Record<string, string | undefined>) {
  const admin = firstAdminFromEnv(env)
  if (admin && (await seedFirstAdmin(payload, admin))) {
    payload.logger.info(
      `Created the first admin, ${admin.email}. Remove FIRST_ADMIN_PASSWORD from .env.`,
    )
  } else if (!admin && (await payload.count({ collection: 'users' })).totalDocs === 0) {
    payload.logger.warn(
      'No users and no FIRST_ADMIN_EMAIL/FIRST_ADMIN_PASSWORD: nobody can sign in.',
    )
  }

  const { file, data } = readSeedData()
  const created = await seedLibraryIfEmpty(payload, data)
  if (created.length) payload.logger.info(`Seeded from ${file}: ${created.join(', ')}`)
}
