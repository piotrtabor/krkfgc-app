/**
 * Who is running a Room command. Commands check the actor themselves,
 * because they write with `overrideAccess` (0038).
 */
export type Actor = {
  /** `null` means not signed in. */
  userId: number | null
  displayName: string
}

/**
 * Temporary stand-in for the signed-in member: sign-in doesn't exist yet
 * (0049).
 */
export function devMember(): Actor {
  return { userId: null, displayName: 'Dev member' }
}
