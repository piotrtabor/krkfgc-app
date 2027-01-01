import { beforeAll, describe, expect, it } from 'vitest'

import { makePasswordLink, passwordLinkOwner } from '@/access/passwordLink'
import { Users } from '@/collections/Users'
import { getPayloadClient } from '@/lib/payload'

import { createMember, deleteAllUsers, localLogin, rest, restLogin, uniqueIp } from './helpers'

beforeAll(async () => {
  await getPayloadClient()
})

describe('the first account', () => {
  it('is an admin, even when the create-first-user form asks for a member (0056)', async () => {
    const payload = await getPayloadClient()
    // The create-first-user screen only works on an empty collection.
    await deleteAllUsers()

    const response = await rest('POST', '/users/first-register', {
      body: {
        email: 'first@example.com',
        password: 'first-password',
        displayName: 'First',
        role: 'member',
      },
    })

    expect(response.status).toBe(200)
    const [first] = (await payload.find({ collection: 'users' })).docs
    expect(first).toMatchObject({ email: 'first@example.com', role: 'admin' })
  })

  it('only the first one: later accounts default to member', async () => {
    const { user } = await createMember()
    expect(user.role).toBe('member')
  })
})

describe('who can manage members (0004, 0056)', () => {
  it('a member cannot create users through /api', async () => {
    const { token } = await createMember()
    const response = await rest('POST', '/users', {
      token,
      body: { email: `x-${Date.now()}@example.com`, password: 'password', displayName: 'X' },
    })
    expect(response.status).toBe(403)
  })

  it('a signed-out visitor cannot create users through /api', async () => {
    const response = await rest('POST', '/users', {
      body: { email: `y-${Date.now()}@example.com`, password: 'password', displayName: 'Y' },
    })
    expect(response.status).toBe(403)
  })

  it('an admin can create a member through /api', async () => {
    const { token } = await createMember({ role: 'admin' })
    const response = await rest('POST', '/users', {
      token,
      body: { email: `z-${Date.now()}@example.com`, password: 'password', displayName: 'Z' },
    })
    expect(response.status).toBe(201)
    expect(response.body.doc.role).toBe('member')
  })

  it('a member cannot make themselves an admin', async () => {
    const { user, token } = await createMember()
    await rest('PATCH', `/users/${user.id}`, { token, body: { role: 'admin' } })
    const payload = await getPayloadClient()
    expect((await payload.findByID({ collection: 'users', id: user.id })).role).toBe('member')
  })

  it('a member can change their own display name', async () => {
    const { user, token } = await createMember()
    const response = await rest('PATCH', `/users/${user.id}`, {
      token,
      body: { displayName: 'Renamed' },
    })
    expect(response.status).toBe(200)
    expect(response.body.doc.displayName).toBe('Renamed')
  })

  it('a member sees only their own account', async () => {
    await createMember()
    const { user, token } = await createMember()
    const response = await rest('GET', '/users', { token })
    expect(response.body.docs.map((doc: { id: number }) => doc.id)).toEqual([user.id])
  })

  it('a member cannot delete another account', async () => {
    const other = await createMember()
    const { token } = await createMember()
    const response = await rest('DELETE', `/users/${other.user.id}`, { token })
    expect(response.status).toBe(403)
  })

  it('the collection is hidden from members in /admin, shown to admins (0024)', async () => {
    const hidden = Users.admin?.hidden as (args: { user: unknown }) => boolean
    expect(hidden({ user: (await createMember()).user })).toBe(true)
    expect(hidden({ user: (await createMember({ role: 'admin' })).user })).toBe(false)
  })
})

describe('at least one admin remains', () => {
  /** The only admin there is, signed in. */
  async function soleAdmin() {
    await deleteAllUsers()
    return createMember({ role: 'admin' })
  }

  const roleOf = async (id: number) => {
    const payload = await getPayloadClient()
    return (await payload.findByID({ collection: 'users', id })).role
  }

  it('the last admin cannot demote themselves', async () => {
    const { user, token } = await soleAdmin()
    const response = await rest('PATCH', `/users/${user.id}`, { token, body: { role: 'member' } })
    expect(response.status).toBe(400)
    expect(await roleOf(user.id)).toBe('admin')
  })

  it('the last admin cannot delete their own account', async () => {
    const { user, token } = await soleAdmin()
    const response = await rest('DELETE', `/users/${user.id}`, { token })
    expect(response.status).toBe(400)
    expect(await roleOf(user.id)).toBe('admin')
  })

  it('a bulk delete of every admin is undone as a whole', async () => {
    const { user, token } = await soleAdmin()
    const other = await createMember({ role: 'admin' })
    await rest('DELETE', '/users?where[role][equals]=admin', { token })
    expect(await roleOf(user.id)).toBe('admin')
    expect(await roleOf(other.user.id)).toBe('admin')
  })

  it('the Local API cannot remove the last admin either', async () => {
    const { user } = await soleAdmin()
    const payload = await getPayloadClient()
    await expect(payload.delete({ collection: 'users', id: user.id })).rejects.toThrow(
      /At least one admin/,
    )
  })

  it('an admin can demote another admin while one remains', async () => {
    const { token } = await soleAdmin()
    const other = await createMember({ role: 'admin' })
    const response = await rest('PATCH', `/users/${other.user.id}`, {
      token,
      body: { role: 'member' },
    })
    expect(response.status).toBe(200)
    expect(await roleOf(other.user.id)).toBe('member')
  })
})

describe('sessions (0030)', () => {
  it('last 3 days', async () => {
    const { email, password } = await createMember()
    const response = await restLogin(email, password, uniqueIp())
    const secondsLeft = response.body.exp - Date.now() / 1000
    expect(secondsLeft).toBeGreaterThan(3 * 24 * 3600 - 60)
    expect(secondsLeft).toBeLessThanOrEqual(3 * 24 * 3600)
  })
})

describe('login limits (0057)', () => {
  it('REST: the 11th failed login from one IP is refused, even with the right password', async () => {
    const ip = uniqueIp()
    const statuses: number[] = []
    // Ten different accounts, so the account lockout can't be what refuses.
    for (let i = 0; i < 10; i++) {
      const { email } = await createMember()
      statuses.push((await restLogin(email, 'wrong', ip)).status)
    }
    const { email, password } = await createMember()
    const eleventh = await restLogin(email, password, ip)

    expect(statuses).toEqual(Array(10).fill(401))
    expect(eleventh.status).toBe(429)
  })

  it('Local API (our /login page): the 11th failed login from one IP is refused', async () => {
    const ip = uniqueIp()
    for (let i = 0; i < 10; i++) {
      const { email } = await createMember()
      expect(await localLogin(email, 'wrong', ip)).toBe(401)
    }
    const { email, password } = await createMember()
    expect(await localLogin(email, password, ip)).toBe(429)
  })

  it('successful logins do not count, so members at one venue never block each other', async () => {
    const ip = uniqueIp()
    for (let i = 0; i < 12; i++) {
      const { email, password } = await createMember()
      expect((await restLogin(email, password, ip)).status).toBe(200)
    }
    const { email } = await createMember()
    expect((await restLogin(email, 'wrong', ip)).status).toBe(401)
  })

  it('a faked earlier X-Forwarded-For entry does not dodge the limit', async () => {
    const ip = uniqueIp()
    const { email, password } = await createMember()
    for (let i = 0; i < 10; i++) await restLogin(email, 'wrong', `198.51.100.${i}, ${ip}`)
    expect((await restLogin(email, password, `192.0.2.1, ${ip}`)).status).toBe(429)
  })

  it('10 failed logins from different IPs lock the account for everyone', async () => {
    const { email, password } = await createMember()
    for (let i = 0; i < 10; i++) await restLogin(email, 'wrong', uniqueIp())
    const response = await restLogin(email, password, uniqueIp())
    expect(response.status).toBe(401)
    expect(response.body.errors[0].message).toMatch(/locked/)
  })
})

describe('setting a password (issue 18)', () => {
  it('nobody can replace a link through the public forgot-password route', async () => {
    const admin = await createMember({ role: 'admin' })
    const { user, email } = await createMember()
    const link = await makePasswordLink(admin.actor, { userId: user.id, kind: 'invite' })
    if (!link.ok) throw new Error(link.error)

    const stranger = await rest('POST', '/users/forgot-password', { body: { email } })
    const asAdmin = await rest('POST', '/users/forgot-password', {
      body: { email },
      token: admin.token,
    })

    expect(stranger.status).toBe(403)
    expect(stranger.body.errors[0].message).toMatch(/Ask an admin/)
    expect(asAdmin.status).toBe(403)
    expect(await passwordLinkOwner(link.url.split('/').at(-1)!)).toEqual({ email })
  })

  it('a new account needs at least 8 characters', async () => {
    const { token } = await createMember({ role: 'admin' })
    const create = (password: string) =>
      rest('POST', '/users', {
        token,
        body: { email: `short-${Date.now()}@example.com`, password, displayName: 'Short' },
      })
    const refused = await create('7-chars')
    expect(refused.status).toBe(400)
    expect(JSON.stringify(refused.body)).toContain('Use at least 8 characters.')
    expect((await create('8-chars!')).status).toBe(201)
  })

  it('so does a changed password, and one set through the public reset route', async () => {
    const admin = await createMember({ role: 'admin' })
    const { user, token, email, password } = await createMember()
    const change = await rest('PATCH', `/users/${user.id}`, {
      token,
      body: { password: '7-chars' },
    })
    expect(change.status).toBe(400)

    const link = await makePasswordLink(admin.actor, { userId: user.id, kind: 'reset' })
    if (!link.ok) throw new Error(link.error)
    const reset = await rest('POST', '/users/reset-password', {
      body: { token: link.url.split('/').at(-1), password: '7-chars' },
    })
    expect(reset.status).toBe(400)
    expect(await localLogin(email, password, uniqueIp())).toBe(200)
  })
})
