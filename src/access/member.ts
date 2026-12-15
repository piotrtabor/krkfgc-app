import { createLocalReq, generatePayloadCookie, logoutOperation, refreshOperation } from 'payload'

import { getPayloadClient } from '@/lib/payload'

import type { Actor } from './actor'

/**
 * The signed-in member, or null. It only checks the session: pages can't
 * set cookies while they render, so extending the session belongs to
 * server actions (0055).
 */
export async function currentMember(headers: Headers): Promise<Actor | null> {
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

/**
 * Ends the session in `headers` on the server, so its token stops working
 * even if it was copied; the member's other devices stay signed in. False
 * without a session.
 */
export async function signOut(headers: Headers): Promise<boolean> {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers })
  if (!user) return false
  const req = await createLocalReq({ user }, payload)
  await logoutOperation({ collection: payload.collections.users, req })
  return true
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
  // Next.js takes the same flags, with a Date and lowercase SameSite.
  return {
    ...cookie,
    value: token,
    expires: cookie.expires ? new Date(cookie.expires) : undefined,
    sameSite: cookie.sameSite?.toLowerCase() as 'lax' | 'strict' | 'none' | undefined,
  }
}

/** The session cookie's name: Payload's prefix plus `-token`. */
export async function sessionCookieName() {
  const payload = await getPayloadClient()
  return `${payload.config.cookiePrefix}-token`
}
