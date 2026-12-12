import { AuthenticationError, LockedAuth } from 'payload'
import { z } from 'zod'

import { getPayloadClient } from '@/lib/payload'

import { type SessionCookie, sessionCookie } from './member'

const Credentials = z.object({
  email: z.string().trim().toLowerCase().min(1),
  password: z.string().min(1),
})

export type SignInError = 'invalid' | 'locked' | 'rate-limited'

export type SignInResult = { ok: true; cookie: SessionCookie } | { ok: false; error: SignInError }

/**
 * Checks an email and password through Payload, so the account lockout and
 * the per-IP limit apply here as on every other login path (0057).
 * `headers` carry the client IP. A wrong password and an unknown email
 * give the same answer.
 */
export async function signIn(input: unknown, headers: Headers): Promise<SignInResult> {
  const parsed = Credentials.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'invalid' }

  const payload = await getPayloadClient()
  try {
    const { token } = await payload.login({
      collection: 'users',
      data: parsed.data,
      req: { headers },
    })
    return { ok: true, cookie: await sessionCookie(token!) }
  } catch (error) {
    if (error instanceof LockedAuth) return { ok: false, error: 'locked' }
    if (error instanceof AuthenticationError) return { ok: false, error: 'invalid' }
    if ((error as { status?: number }).status === 429) return { ok: false, error: 'rate-limited' }
    throw error
  }
}
