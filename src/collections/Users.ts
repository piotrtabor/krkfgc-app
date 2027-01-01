import { APIError, type CollectionConfig, ValidationError } from 'payload'

import { MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT } from '@/access/passwordRules'
import { adminsOnly, adminsOnlyField, adminsOrSelf, isAdmin, membersOnly } from '@/access/roles'
import { clientIp, rateLimit, refund } from '@/limits'

/** Members, who sign in to run rooms (0004). */
export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'displayName',
    defaultColumns: ['displayName', 'email', 'role'],
    // Only admins manage members (0024).
    hidden: ({ user }) => !isAdmin(user),
  },
  auth: {
    tokenExpiration: 3 * 24 * 60 * 60, // seconds: 3 days (0030)
    maxLoginAttempts: 10,
    lockTime: 10 * 60 * 1000, // milliseconds: 10 minutes (0030)
    // Never sent over plain http. Browsers make an exception for
    // http://localhost, so development works; signing in from another
    // device against a dev machine's http:// address doesn't.
    cookies: { secure: true },
  },
  access: {
    // Payload lets any signed-in account create users unless told otherwise,
    // and has no "disable registration" switch (0004).
    create: adminsOnly,
    read: adminsOrSelf,
    // Members edit their own account, for their password; the role field
    // below keeps them from promoting themselves (0056).
    update: adminsOrSelf,
    delete: adminsOnly,
    unlock: adminsOnly,
    admin: membersOnly,
  },
  hooks: {
    beforeOperation: [
      // Runs first on every login path: /login, /admin and /api (0057).
      ({ operation, req }) => {
        if (operation !== 'login') return
        const verdict = rateLimit('login', clientIp(req.headers))
        if (!verdict.ok) {
          throw new APIError('Too many failed logins. Try again later.', 429, null, true)
        }
      },
      // Payload's forgot-password route is public, and each call replaces the
      // member's token: a stranger who knows an email could break a link
      // already sent. Only makePasswordLink may ask (issue 18, Decisions).
      ({ operation, req }) => {
        if (operation === 'forgotPassword' && req.payloadAPI !== 'local') {
          throw new APIError('Ask an admin for a link to set a new password.', 403, null, true)
        }
      },
      // Payload's own minimum is 3. Every way of setting a password passes
      // here; signing in doesn't count, so an older, shorter password works
      // until it is changed (issue 18, Decisions).
      ({ args, operation, req }) => {
        if (!['create', 'update', 'resetPassword'].includes(operation)) return
        const password = (args as { data?: { password?: unknown } }).data?.password
        if (typeof password === 'string' && password.length < MIN_PASSWORD_LENGTH) {
          throw new ValidationError({
            collection: 'users',
            errors: [{ message: PASSWORD_TOO_SHORT, path: 'password' }],
            req,
          })
        }
      },
    ],
    // Only failures count toward the per-IP limit, so members signing in
    // together from one venue never block each other (0057).
    afterLogin: [
      ({ req }) => {
        refund('login', clientIp(req.headers))
      },
    ],
    // At least one admin remains (0058). It runs once per operation, inside
    // its transaction, so a bulk delete or update is undone as a whole;
    // per-document hooks would let a bulk action through.
    afterOperation: [
      async ({ operation, req }) => {
        if (!['delete', 'deleteByID', 'update', 'updateByID'].includes(operation)) return
        const { totalDocs } = await req.payload.count({
          collection: 'users',
          where: { role: { equals: 'admin' } },
          req,
        })
        if (totalDocs === 0) {
          throw new APIError('At least one admin must remain.', 400, null, true)
        }
      },
    ],
    beforeChange: [
      async ({ operation, data, req }) => {
        if (operation !== 'create') return data
        // Payload's create-first-user screen skips access rules and the
        // role would default to member: then nobody could add members (0056).
        const { totalDocs } = await req.payload.count({ collection: 'users', req })
        return totalDocs === 0 ? { ...data, role: 'admin' } : data
      },
    ],
  },
  fields: [
    {
      // Shows buttons and stores nothing. First, so it sits right under
      // Payload's email and password fields.
      name: 'passwordTools',
      type: 'ui',
      admin: {
        components: { Field: '/collections/users/PasswordTools#PasswordTools' },
        disableListColumn: true,
      },
    },
    {
      name: 'displayName',
      type: 'text',
      required: true,
      maxLength: 40,
      admin: { description: 'Shown to other members, such as "last saved by".' },
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'member',
      options: [
        { label: 'Member', value: 'member' },
        { label: 'Admin', value: 'admin' },
      ],
      access: {
        create: adminsOnlyField,
        update: adminsOnlyField,
      },
      admin: { description: 'Admins create, promote and remove members.' },
    },
  ],
}
