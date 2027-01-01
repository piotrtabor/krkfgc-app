import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { currentMember } from '@/access/member'
import { makePasswordLink, passwordLinkOwner, setPassword } from '@/access/passwordLink'
import { getPayloadClient } from '@/lib/payload'

import { createMember, localLogin, uniqueIp } from './helpers'

let admin: Awaited<ReturnType<typeof createMember>>

beforeAll(async () => {
  await getPayloadClient()
  admin = await createMember({ role: 'admin' })
})

/** The token at the end of a link an admin made for this member. */
async function tokenFor(userId: number, kind: 'invite' | 'reset' = 'reset') {
  const result = await makePasswordLink(admin.actor, { userId, kind })
  if (!result.ok) throw new Error(`No link: ${result.error}`)
  return result.url.split('/').at(-1)!
}

afterEach(() => {
  vi.useRealTimers()
})

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

/** Moves the clock only: real timers keep the database driver working. */
const jumpAhead = (ms: number) => {
  vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + ms })
}

const NO_LONGER_VALID = { ok: false, error: 'invalid-link' }

describe('a password link (issue 18)', () => {
  it('sets the password and signs the member in', async () => {
    const { user, email, password } = await createMember()
    const link = await makePasswordLink(admin.actor, { userId: user.id, kind: 'invite' })
    expect(link).toEqual({
      ok: true,
      url: expect.stringMatching(/^http:\/\/localhost:3000\/set-password\/[0-9a-f]{40}$/),
    })

    const token = await tokenFor(user.id)
    const result = await setPassword({ token, password: 'my-own-password' })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    const headers = new Headers({ cookie: `${result.cookie.name}=${result.cookie.value}` })
    expect(await currentMember(headers)).toMatchObject({ userId: user.id })
    expect(await localLogin(email, 'my-own-password', uniqueIp())).toBe(200)
    expect(await localLogin(email, password, uniqueIp())).toBe(401)
  })
  it('works once', async () => {
    const { user, email } = await createMember()
    const token = await tokenFor(user.id)
    await setPassword({ token, password: 'my-own-password' })

    expect(await setPassword({ token, password: 'someone-elses' })).toEqual(NO_LONGER_VALID)
    expect(await localLogin(email, 'my-own-password', uniqueIp())).toBe(200)
  })

  it('stops working when a new one is made', async () => {
    const { user } = await createMember()
    const first = await tokenFor(user.id)
    const second = await tokenFor(user.id)

    expect(await setPassword({ token: first, password: 'my-own-password' })).toEqual(
      NO_LONGER_VALID,
    )
    expect(await setPassword({ token: second, password: 'my-own-password' })).toMatchObject({
      ok: true,
    })
  })

  it.each([
    ['reset', 59 * MINUTE, 61 * MINUTE],
    ['invite', 7 * DAY - MINUTE, 7 * DAY + MINUTE],
  ] as const)('of the %s kind expires on time', async (kind, before, after) => {
    const { user } = await createMember()
    const token = await tokenFor(user.id, kind)

    jumpAhead(before)
    expect(await passwordLinkOwner(token)).not.toBeNull()
    vi.useRealTimers()
    jumpAhead(after)
    expect(await passwordLinkOwner(token)).toBeNull()
    expect(await setPassword({ token, password: 'my-own-password' })).toEqual(NO_LONGER_VALID)
  })

  it('signs the member out everywhere else', async () => {
    const { user, token: oldSession } = await createMember()
    await setPassword({ token: await tokenFor(user.id), password: 'my-own-password' })
    const headers = new Headers({ cookie: `payload-token=${oldSession}` })
    expect(await currentMember(headers)).toBeNull()
  })

  it('keeps working after a password that is too short', async () => {
    const { user } = await createMember()
    const token = await tokenFor(user.id)
    expect(await setPassword({ token, password: '7-chars' })).toEqual({
      ok: false,
      error: 'too-short',
    })
    expect(await setPassword({ token, password: '8-chars!' })).toMatchObject({ ok: true })
  })
})

describe('passwordLinkOwner', () => {
  it('says whose account the link is for, without using the link up', async () => {
    const { user, email } = await createMember()
    const token = await tokenFor(user.id)
    expect(await passwordLinkOwner(token)).toEqual({ email })
    expect(await passwordLinkOwner(token)).toEqual({ email })
  })

  it('is null for a used, unknown or empty token', async () => {
    const { user } = await createMember()
    const token = await tokenFor(user.id)
    await setPassword({ token, password: 'my-own-password' })
    expect(await passwordLinkOwner(token)).toBeNull()
    expect(await passwordLinkOwner('0'.repeat(40))).toBeNull()
    expect(await passwordLinkOwner('')).toBeNull()
  })
})

describe('who can make a link', () => {
  it('not a member, not even for themselves', async () => {
    const { user, actor } = await createMember()
    expect(await makePasswordLink(actor, { userId: user.id, kind: 'reset' })).toEqual({
      ok: false,
      error: 'forbidden',
    })
  })

  it('not a signed-out visitor', async () => {
    const { user } = await createMember()
    expect(await makePasswordLink(null, { userId: user.id, kind: 'reset' })).toEqual({
      ok: false,
      error: 'unauthenticated',
    })
  })

  it('an admin gets an error for a member who was deleted, or a made-up kind', async () => {
    const { user } = await createMember()
    expect(await makePasswordLink(admin.actor, { userId: user.id, kind: 'forever' })).toEqual({
      ok: false,
      error: 'invalid',
    })
    const payload = await getPayloadClient()
    await payload.delete({ collection: 'users', id: user.id })
    expect(await makePasswordLink(admin.actor, { userId: user.id, kind: 'reset' })).toEqual({
      ok: false,
      error: 'not-found',
    })
  })
})
