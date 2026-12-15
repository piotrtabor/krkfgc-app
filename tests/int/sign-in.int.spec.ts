import { beforeAll, describe, expect, it } from 'vitest'

import { currentMember } from '@/access/member'
import { signIn } from '@/access/signIn'
import { getPayloadClient } from '@/lib/payload'

import { createMember, uniqueIp } from './helpers'

const from = (ip: string) => new Headers({ 'x-forwarded-for': ip })

beforeAll(async () => {
  await getPayloadClient()
})

describe('signIn', () => {
  it('returns a session cookie that signs the member in for 3 days', async () => {
    const { user, email, password } = await createMember()
    const result = await signIn({ email, password }, from(uniqueIp()))

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.cookie).toMatchObject({ name: 'payload-token', httpOnly: true, path: '/' })
    const daysLeft = (result.cookie.expires!.getTime() - Date.now()) / 86_400_000
    expect(daysLeft).toBeCloseTo(3, 1)
    const headers = new Headers({ cookie: `${result.cookie.name}=${result.cookie.value}` })
    expect(await currentMember(headers)).toMatchObject({ userId: user.id })
  })

  it('accepts the email in any case, with stray spaces', async () => {
    const { email, password } = await createMember()
    const result = await signIn({ email: ` ${email.toUpperCase()} `, password }, from(uniqueIp()))
    expect(result.ok).toBe(true)
  })

  it('refuses a wrong password', async () => {
    const { email } = await createMember()
    expect(await signIn({ email, password: 'wrong' }, from(uniqueIp()))).toEqual({
      ok: false,
      error: 'invalid',
    })
  })

  it('refuses an unknown email the same way, so it does not reveal who has an account', async () => {
    expect(await signIn({ email: 'nobody@example.com', password: 'x' }, from(uniqueIp()))).toEqual({
      ok: false,
      error: 'invalid',
    })
  })

  it('refuses missing fields without asking Payload', async () => {
    expect(await signIn({ email: '', password: '' }, from(uniqueIp()))).toEqual({
      ok: false,
      error: 'invalid',
    })
  })

  it('says when the account is locked (0030)', async () => {
    const { email, password } = await createMember()
    for (let i = 0; i < 10; i++) await signIn({ email, password: 'wrong' }, from(uniqueIp()))
    expect(await signIn({ email, password }, from(uniqueIp()))).toEqual({
      ok: false,
      error: 'locked',
    })
  })

  it('says when the network has too many failed logins (0057)', async () => {
    const ip = uniqueIp()
    for (let i = 0; i < 10; i++) {
      await signIn({ email: `nobody-${i}@example.com`, password: 'x' }, from(ip))
    }
    const { email, password } = await createMember()
    expect(await signIn({ email, password }, from(ip))).toEqual({
      ok: false,
      error: 'rate-limited',
    })
  })
})
