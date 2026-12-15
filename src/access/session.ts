import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'

import type { Actor } from './actor'
import { refreshedToken, currentMember } from './member'
import { loginPath } from './next'

/**
 * The request's headers, with the cookies as they are now. A server action
 * that sets a cookie re-renders the page in the same request: `cookies()`
 * then holds the new session, but `headers()` still holds the request's.
 * Without this, signing in from the dashboard's dialog re-rendered the page
 * as signed out, which went through /login and back and lost the drafts.
 */
async function headersWithCurrentCookies(): Promise<Headers> {
  const result = new Headers(await headers())
  result.set('cookie', (await cookies()).toString())
  return result
}

/**
 * The member viewing a members' page; a signed-out visitor goes to /login
 * and comes back to `path` afterwards (0046). It only checks the session
 * (0055).
 */
export async function memberOrLogin(path: string): Promise<Actor> {
  const member = await currentMember(await headersWithCurrentCookies())
  if (!member) redirect(loginPath(path))
  return member
}

/**
 * The member running a server action, with their session extended by
 * another 3 days (0055). Only server actions and route handlers may set
 * cookies, so pages use `currentMember` instead.
 */
export async function actingMember(): Promise<Actor | null> {
  const fresh = await refreshedToken(await headers())
  if (!fresh) return null
  ;(await cookies()).set(fresh.cookie)
  return fresh.member
}
