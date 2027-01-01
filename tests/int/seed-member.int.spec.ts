import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'

import { getPayloadClient } from '@/lib/payload'
import { e2eAdminFromEnv, e2eMemberFromEnv, ensureMember } from '@/seed/seed'

import { createMember, localLogin, uniqueIp } from './helpers'

beforeAll(async () => {
  await getPayloadClient()
  // Some account exists, as it does once an admin has signed up, so the
  // first-admin rule (0056) doesn't apply here.
  await createMember({ role: 'admin' })
})

describe('ensureMember', () => {
  it('creates a member who can sign in, once', async () => {
    const payload = await getPayloadClient()
    const email = `e2e-${randomUUID().slice(0, 8)}@example.com`
    const member = { email, password: 'e2e-password', displayName: 'E2E member' }

    expect(await ensureMember(payload, member)).toBe(true)
    expect(await ensureMember(payload, member)).toBe(false)

    const { docs } = await payload.find({
      collection: 'users',
      where: { email: { equals: email } },
    })
    expect(docs).toHaveLength(1)
    expect(docs[0].role).toBe('member')
    expect(await localLogin(email, 'e2e-password', uniqueIp())).toBe(200)
  })
})

describe('e2eAdminFromEnv', () => {
  it('is an admin, and null unless both variables are set', async () => {
    const email = `e2e-${randomUUID().slice(0, 8)}@example.com`
    const admin = e2eAdminFromEnv({ E2E_ADMIN_EMAIL: email, E2E_ADMIN_PASSWORD: 'e2e-password' })
    const payload = await getPayloadClient()
    await ensureMember(payload, admin!)
    const { docs } = await payload.find({
      collection: 'users',
      where: { email: { equals: email } },
    })
    expect(docs[0].role).toBe('admin')
    expect(e2eAdminFromEnv({ E2E_ADMIN_EMAIL: email })).toBeNull()
  })
})

describe('e2eMemberFromEnv', () => {
  it('is the member named by E2E_MEMBER_EMAIL and E2E_MEMBER_PASSWORD', () => {
    expect(
      e2eMemberFromEnv({ E2E_MEMBER_EMAIL: 'e2e@example.com', E2E_MEMBER_PASSWORD: 'pw' }),
    ).toEqual({ email: 'e2e@example.com', password: 'pw', displayName: 'E2E member' })
  })

  it('is null unless both are set, so production never gets a test account', () => {
    expect(e2eMemberFromEnv({})).toBeNull()
    expect(e2eMemberFromEnv({ E2E_MEMBER_EMAIL: 'e2e@example.com' })).toBeNull()
  })
})
