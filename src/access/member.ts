import { createLocalReq, generatePayloadCookie, refreshOperation } from 'payload'

import { getPayloadClient } from '@/lib/payload'

import type { Actor } from './actor'

/**
 * The signed-in member, or null. It only checks the session: pages can't
 * set cookies while they render, so extending the session belongs to
 * server actions (0055).
 */
export async function requireMember(headers: Headers): Promise<Actor | null> {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers })
  return user ? { userId: user.id, displayName: user.displayName } : null
}

/**
 * A new session cookie valid for another 3 days, or null without a session.
 * Payload's refresh moves the session's expiry on the user row and signs a
 * new token for the same session (0030, 0055).
 */
export async function refreshedToken(headers: Headers) {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers })
  if (!user) return null

  const req = await createLocalReq({ user }, payload)
  const { refreshedToken: token } = await refreshOperation({
    collection: payload.collections.users,
    req,
  })
  const member: Actor = { userId: user.id, displayName: user.displayName }
  return { token, member, cookie: await sessionCookie(token) }
}

export type SessionCookie = Awaited<ReturnType<typeof sessionCookie>>

/**
 * The cookie that carries a session token, with the name, lifetime and
 * flags of Payload's own, so `/admin` and our pages share one sign-in.
 */
export async function sessionCookie(token: string) {
  const payload = await getPayloadClient()
  const auth = payload.collections.users.config.auth
  const cookie = generatePayloadCookie({
    collectionAuthConfig: auth,
    cookiePrefix: payload.config.cookiePrefix,
    returnCookieAsObject: true,
    token,
  })
  return {
    name: cookie.name,
    value: token,
    expires: cookie.expires ? new Date(cookie.expires) : undefined,
    httpOnly: true,
    path: '/',
    sameSite: 'lax' as const,
    secure: auth.cookies.secure ?? false,
  }
}
