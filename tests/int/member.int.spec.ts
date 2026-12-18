import { beforeAll, describe, expect, it } from 'vitest'

import { refreshedToken, currentMember, sessionCookie, signOut } from '@/access/member'
import { getPayloadClient } from '@/lib/payload'

import { createMember, rest, restLogin, uniqueIp } from './helpers'
import { jwtDecode } from './jwt'

const cookie = (token: string) => new Headers({ cookie: `payload-token=${token}` })

beforeAll(async () => {
  await getPayloadClient()
})

describe('currentMember', () => {
  it('is the signed-in member, from the session cookie', async () => {
    // On an empty database the first account becomes the admin (0056).
    await createMember({ role: 'admin' })
    const { user, token } = await createMember()
    expect(await currentMember(cookie(token))).toEqual({
      userId: user.id,
      displayName: user.displayName,
      isAdmin: false,
    })
  })

  it('says whether the member is an admin, for deleting rooms (issue 04, Decisions)', async () => {
    const { token } = await createMember({ role: 'admin' })
    expect(await currentMember(cookie(token))).toMatchObject({ isAdmin: true })
  })

  it('is null without a session', async () => {
    expect(await currentMember(new Headers())).toBeNull()
  })

  it('is null for a forged token', async () => {
    expect(await currentMember(cookie('not.a.token'))).toBeNull()
  })

  it('is null once the member has signed out', async () => {
    const { token } = await createMember()
    expect((await rest('POST', '/users/logout', { token })).status).toBe(200)
    // The token itself is still unexpired; the session it names is gone.
    expect(await currentMember(cookie(token))).toBeNull()
  })
})

describe('signOut', () => {
  it('ends the session, so the old token no longer signs anyone in', async () => {
    const { token } = await createMember()
    expect(await signOut(cookie(token))).toBe(true)
    expect(await currentMember(cookie(token))).toBeNull()
  })

  it('ends only that session: the member stays signed in elsewhere', async () => {
    const { email, password, token: phone } = await createMember()
    const laptop = (await rest('POST', '/users/login', { body: { email, password } })).body.token
    await signOut(cookie(phone))
    expect(await currentMember(cookie(laptop))).not.toBeNull()
  })

  it('does nothing without a session', async () => {
    expect(await signOut(new Headers())).toBe(false)
  })
})

describe('refreshedToken (0055)', () => {
  it('is a new token for the same session, valid for another 3 days', async () => {
    const { user, token } = await createMember()
    // Token expiry has one-second precision.
    await new Promise((resolve) => setTimeout(resolve, 1100))

    const fresh = await refreshedToken(cookie(token))

    expect(fresh).not.toBeNull()
    expect(jwtDecode(fresh!.token).exp).toBeGreaterThan(jwtDecode(token).exp)
    expect(jwtDecode(fresh!.token).sid).toBe(jwtDecode(token).sid)
    expect(await currentMember(cookie(fresh!.token))).toMatchObject({ userId: user.id })
  })

  it('is null without a session, so a signed-out save stays signed out', async () => {
    expect(await refreshedToken(new Headers())).toBeNull()
  })
})

describe('the session cookie', () => {
  it('is Secure, so the browser never sends it over plain http', async () => {
    expect(await sessionCookie('token')).toMatchObject({ secure: true })
  })

  it('has the same flags as the one /admin sets, so both share one sign-in', async () => {
    const { email, password } = await createMember()
    const admin = await restLogin(email, password, uniqueIp())
    const ours = await sessionCookie('token')

    const flags = admin.headers.get('set-cookie')!.split(';').slice(1)
    const attribute = (name: string) =>
      flags
        .map((flag) => flag.trim().split('='))
        .find(([key]) => key.toLowerCase() === name.toLowerCase())
    expect(attribute('Secure')).toBeDefined()
    expect(attribute('HttpOnly')).toBeDefined()
    expect(attribute('Path')?.[1]).toBe(ours.path)
    expect(attribute('SameSite')?.[1].toLowerCase()).toBe(ours.sameSite)
  })
})
