/**
 * Who is running a Room command: the signed-in member. Commands take
 * `Actor | null` and refuse `null` themselves, because they write with
 * `overrideAccess` (0038).
 */
export type Actor = {
  userId: number
  displayName: string
}
