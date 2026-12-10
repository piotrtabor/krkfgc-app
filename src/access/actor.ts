/**
 * Who is running a Room command. Commands take an actor from the start, so
 * adding sign-in (issue 02) changes where the actor comes from, not the
 * commands.
 */
export type Actor = {
  /** The member's user id; `null` for the slice 01 stand-in. */
  userId: number | null
  displayName: string
}

/**
 * Slice 01 has no sign-in yet (0049), so every request acts as this
 * stand-in member. Issue 02 replaces it with the signed-in member and
 * deletes this function.
 */
export function devMember(): Actor {
  return { userId: null, displayName: 'Dev member' }
}
