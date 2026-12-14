import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'

import { getPayloadClient } from '@/lib/payload'
import { readSeedData, seed } from '@/seed/seed'
import { firstAdminFromEnv, seedFirstAdmin, seedLibraryIfEmpty } from '@/seed/startup'

import { createMember, deleteAllUsers, localLogin, uniqueIp } from './helpers'

beforeAll(async () => {
  // The library as every test file seeds it, so the order of the games
  // (other tests use the first one) never depends on which file runs first.
  const payload = await getPayloadClient()
  await seed(payload, readSeedData().data)
})

const newAdmin = () => ({
  email: `admin-${randomUUID().slice(0, 8)}@example.com`,
  password: 'first-admin-password',
  displayName: 'Admin',
})

describe('seedFirstAdmin', () => {
  it('creates the admin from the env vars when there are no users', async () => {
    const payload = await getPayloadClient()
    await deleteAllUsers()
    const admin = newAdmin()

    expect(await seedFirstAdmin(payload, admin)).toBe(true)

    const { docs } = await payload.find({ collection: 'users' })
    expect(docs).toHaveLength(1)
    expect(docs[0]).toMatchObject({ email: admin.email, role: 'admin' })
    expect(await localLogin(admin.email, admin.password, uniqueIp())).toBe(200)
  })

  it('does nothing once any user exists, so a removed admin never comes back', async () => {
    const payload = await getPayloadClient()
    await createMember()
    const admin = newAdmin()

    expect(await seedFirstAdmin(payload, admin)).toBe(false)

    const found = await payload.count({
      collection: 'users',
      where: { email: { equals: admin.email } },
    })
    expect(found.totalDocs).toBe(0)
  })
})

describe('firstAdminFromEnv', () => {
  it('is the admin named by FIRST_ADMIN_EMAIL and FIRST_ADMIN_PASSWORD', () => {
    expect(
      firstAdminFromEnv({ FIRST_ADMIN_EMAIL: 'owner@example.com', FIRST_ADMIN_PASSWORD: 'pw' }),
    ).toEqual({ email: 'owner@example.com', password: 'pw', displayName: 'Admin' })
  })

  it('is null unless both are set', () => {
    expect(firstAdminFromEnv({})).toBeNull()
    expect(firstAdminFromEnv({ FIRST_ADMIN_EMAIL: 'owner@example.com' })).toBeNull()
  })
})

describe('seedLibraryIfEmpty', () => {
  it('leaves a library that has games alone, so a deleted game never comes back', async () => {
    const payload = await getPayloadClient()
    const shortCode = `new-${randomUUID().slice(0, 6)}`

    const created = await seedLibraryIfEmpty(payload, {
      games: [
        {
          name: 'New',
          shortCode,
          hudLayout: { playersTop: 0, playersGap: 300, titleTop: 0, logoTop: 900 },
        },
      ],
      themes: [],
    })

    expect(created).toEqual([])
    const found = await payload.count({
      collection: 'games',
      where: { shortCode: { equals: shortCode } },
    })
    expect(found.totalDocs).toBe(0)
  })
})
