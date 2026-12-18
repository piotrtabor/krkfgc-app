import { isAdmin } from './roles'

/**
 * Who is running a Room command: the signed-in member. Commands take
 * `Actor | null` and refuse `null` themselves, because they write with
 * `overrideAccess` (0038). `isAdmin` is read with the session on every
 * request, so a demoted admin loses it at their next click (issue 04,
 * Decisions).
 */
export type Actor = {
  userId: number
  displayName: string
  isAdmin: boolean
}

export const toActor = (user: {
  id: number
  displayName: string
  role?: string | null
}): Actor => ({
  userId: user.id,
  displayName: user.displayName,
  isAdmin: isAdmin(user),
})
