import { cookies, headers } from 'next/headers'

import type { Actor } from './actor'
import { refreshedToken } from './member'

/**
 * The member running a server action, with their session extended by
 * another 3 days (0055). Only server actions and route handlers may set
 * cookies, so pages use `requireMember` instead.
 */
export async function actingMember(): Promise<Actor | null> {
  const fresh = await refreshedToken(await headers())
  if (!fresh) return null
  ;(await cookies()).set(fresh.cookie)
  return fresh.member
}
