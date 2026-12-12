import type { Access, FieldAccess, PayloadRequest } from 'payload'

/** Admins create, promote and remove members (0004). */
export const isAdmin = (user: object | null | undefined) =>
  Boolean(user && 'role' in user && user.role === 'admin')

export const adminsOnly: Access = ({ req }) => isAdmin(req.user)

export const adminsOnlyField: FieldAccess = ({ req }) => isAdmin(req.user)

/**
 * Any signed-in account: admins are members too. It returns a plain
 * boolean, so it also fits `access.admin`, which takes no query.
 */
export const membersOnly = ({ req }: { req: PayloadRequest }): boolean => Boolean(req.user)

/** Admins reach every account; a member only their own. */
export const adminsOrSelf: Access = ({ req }) => {
  if (!req.user) return false
  if (isAdmin(req.user)) return true
  return { id: { equals: req.user.id } }
}
