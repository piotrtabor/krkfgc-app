# Payload 3: users, roles and admin access

<!-- cspell:words ecommerce xact -->

Researched 2026-12-12 against the installed `payload` **3.95.0** (`node_modules/payload/package.json`). Paths under `payload/dist/` below are in `node_modules/payload/dist/`, and they are the authority for our version. GitHub links are to the `3.x` branch, as in `payload-v3.md`.

## Summary

- **Role field.** The official ecommerce template and the auth and multi-tenant examples all use a `roles` select with `hasMany: true`. The website template has no roles at all. Our single `role` select is a deliberate simplification (0056), and it is justified for two roles where admin implies member.
- **First user.** Payload's `/first-register` creates the user with `overrideAccess: true`, so access rules and field access are skipped. Payload gives the first user no role. The ecommerce template makes the first user an admin with a field hook, `ensureFirstUserIsAdmin`, and our collection hook does the same job.
- **Self-promotion.** The official pattern is field-level `create` and `update` access on the role field that returns `true` only for admins. A denied value is **silently dropped**, not rejected. We do the same.
- **Self-service.** `adminOrSelf` (ecommerce) and `adminsAndUser` (auth example) are the same function as our `adminsOrSelf`.
- **Last admin.** Payload has **no built-in guard**. I found no official example or plugin for it, and no Payload GitHub discussion about it. You have to write it yourself, and per-document hooks (`beforeChange`, `beforeDelete`) are **not safe for bulk operations**. Recommendation: one `afterOperation` hook that counts admins inside the operation's transaction and throws if none are left. Payload then rolls the whole operation back.
- **Plugins.** No official Payload plugin handles roles. The community RBAC plugins add a roles collection and permission matrices, which is far more than two roles need. Not worth it for us.

---

## 1. Role field shape

| Source               | Field   | Shape                                                                                                                                                                                                 |
| -------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ecommerce template   | `roles` | `select`, `hasMany: true`, default `['customer']`, options `admin`, `customer` ([Users](https://github.com/payloadcms/payload/blob/3.x/templates/ecommerce/src/collections/Users/index.ts))           |
| auth example         | `roles` | `select`, `hasMany: true`, `saveToJWT: true` ([Users.ts](https://github.com/payloadcms/payload/blob/3.x/examples/auth/src/collections/Users.ts))                                                      |
| multi-tenant example | `roles` | `select`, `hasMany: true`, options `super-admin`, `user`, plus per-tenant `roles` rows ([Users](https://github.com/payloadcms/payload/blob/3.x/examples/multi-tenant/src/collections/Users/index.ts)) |
| website template     | none    | every signed-in user can do everything (`access: authenticated`) ([Users](https://github.com/payloadcms/payload/blob/3.x/templates/website/src/collections/Users/index.ts))                           |

The role checks are `checkRole(['admin'], user)`, which tests `user.roles.some(...)` ([utilities.ts](https://github.com/payloadcms/payload/blob/3.x/templates/ecommerce/src/access/utilities.ts)). The access-control docs give no example with roles; their field example is a placeholder `({ req: { user } }) => { ... }` (https://payloadcms.com/docs/access-control/fields).

Note: on `3.x`, `examples/auth` still imports from `payload/types`, a v2 path. Treat that example as stale and the ecommerce template as the current reference.

**Ours.** A single `role` select, `admin` or `member` (`src/collections/Users.ts`). 0056 rejected the array because, with two roles where admin implies member, a list only adds invalid states (empty, or both). **Justified.** If a third role that isn't a superset of the others ever arrives, moving to `hasMany` is a data migration plus changing `isAdmin`. That is the cost of the choice, and it is small.

## 2. The first user

- `registerFirstUserOperation` throws `Forbidden` if any user already exists, then calls `payload.create({ ..., overrideAccess: true, req })` (`payload/dist/auth/operations/registerFirstUser.js:31,40`). The whole operation runs in one transaction.
- `overrideAccess: true` also skips field access: `accessResult = overrideAccess ? true : await field.access[operation](...)` (`payload/dist/fields/hooks/beforeValidate/promise.js:222`). The create-first-user form renders every field, role included ("In create-first-user we should always allow all fields", `@payloadcms/next/dist/views/CreateFirstUser/index.js:48`).
- Payload assigns **no role**: the role is whatever the form sends, or the field's `defaultValue`.
- The ecommerce template's fix is a **field** `beforeChange` hook on `roles`. On `create`, if `find({ collection: 'users', limit: 0 })` returns `totalDocs === 0`, it appends `'admin'` ([ensureFirstUserIsAdmin.ts](https://github.com/payloadcms/payload/blob/3.x/templates/ecommerce/src/collections/Users/hooks/ensureFirstUserIsAdmin.ts)). It does not pass `req`, so its query runs outside the transaction.

**Ours.** A **collection** `beforeChange` hook that sets `role: 'admin'` when `count` is 0, and it passes `req`. Same idea, slightly more correct: the count runs inside the first-register transaction (the docs say to "pass `req` to nested database operations in hooks so they share the active transaction", https://payloadcms.com/docs/database/transactions). **Match.**

## 3. Field access on the role (no self-promotion)

- The official pattern is `access: { create: adminOnlyFieldAccess, update: adminOnlyFieldAccess }`, and ecommerce adds `read` too ([adminOnlyFieldAccess.ts](https://github.com/payloadcms/payload/blob/3.x/templates/ecommerce/src/access/adminOnlyFieldAccess.ts)). The auth example also has a `protectRoles` field hook that forces `['user']` for non-admins, as a second layer ([protectRoles.ts](https://github.com/payloadcms/payload/blob/3.x/examples/auth/src/collections/hooks/protectRoles.ts)).
- Field access returns a boolean. When it is denied, the value is dropped, and "the operation will **not** throw an error" (https://payloadcms.com/docs/access-control/fields). In code: `delete siblingData[field.name]` (`payload/dist/fields/hooks/beforeValidate/promise.js:230-231`).

**Ours.** `adminsOnlyField` on `create` and `update`. **Match.** We don't restrict `read`: members may see their own role, which is harmless. Gotcha: a member whose role edit is dropped gets a 200, not an error. That is fine, because our UI never offers them the field.

## 4. Keeping at least one admin

**Built-in?** No. Payload offers `disableBulkDelete` and `disableBulkEdit` on a collection ("Disable the bulk delete operation for the collection in the admin panel and the API", `payload/dist/collections/config/types.d.ts:494,498`), but nothing about roles. I found **no official example, plugin or GitHub discussion** on the last admin (searched the issues and discussions of payloadcms/payload for "last admin"). The nearest community thread protects the _first_ user with a flag and field access, which is a different rule (https://payloadcms.com/community-help/discord/ensuring-the-first-users-role-cant-be-changed). UNVERIFIED: that no such discussion exists anywhere; I only searched those places.

**How the operations run (from the source):**

- A bulk `delete` or `update` loads the matching docs, then runs each doc's hooks **in parallel** (`Promise.all`), all sharing one transaction, unless the adapter sets `bulkOperationsSingleTransaction` (default `false`, `payload/dist/database/createDatabaseAdapter.js:34`). See `payload/dist/collections/operations/delete.js:246` and `update.js:341`.
- A per-doc error is **caught and pushed to `errors`**, and the operation still commits the other docs (`delete.js` catch block around line 225, `update.js:305-314`).
- `afterOperation` runs once at the end, inside the same `try` and before the commit. If it throws, the operation calls `killTransaction` and rolls **everything** back (`delete.js:262-280`, `deleteByID.js:204-221`, `updateByID.js:213-240`, `update.js:353-379`). Its `operation` is `'delete'`, `'deleteByID'`, `'update'` or `'updateByID'`.
- Hooks run on the Local API too, even with `overrideAccess: true`. Only access checks are skipped.

**Why the obvious hooks are not enough.** Say a `beforeDelete` counts the other admins and throws if there are none. In a bulk delete of admins A and B, both hooks count before either row is gone, both see one other admin, and both deletes go through. Even when one hook does throw, its error only lands in `errors`, and the other deletes commit. I reasoned this from the code above and did not reproduce it.

**Recommendation: one `afterOperation` check.**

```ts
// src/collections/Users.ts, hooks
afterOperation: [
  async ({ operation, req, result }) => {
    if (!['delete', 'deleteByID', 'update', 'updateByID'].includes(operation)) return result
    // Counted inside the operation's transaction, so it sees the rows this
    // operation just deleted or demoted; throwing rolls them all back.
    const { totalDocs } = await req.payload.count({
      collection: 'users',
      where: { role: { equals: 'admin' } },
      req,
    })
    if (totalDocs === 0) {
      throw new APIError('At least one admin must remain.', 400, null, true)
    }
    return result
  },
],
```

What it covers: demoting yourself or another admin (single and bulk edit), deleting an admin (single and bulk), and REST, the admin panel and the Local API alike. It runs one indexed count per users write. A member changing their password pays for it too, which is fine at our size.

**Edge cases.**

- **Our own test wipes all users.** `tests/int/users.int.spec.ts:16` calls `payload.delete({ collection: 'users', where: { id: { exists: true } } })` to reach an empty collection. The guard would block it. Recommend the test uses `payload.db.deleteMany({ collection: 'users', where: {} })`, the adapter call, which runs no hooks, so production code needs no bypass flag. The alternative is a `req.context` flag that the hook checks. That works, but it is a door into the rule.
- **Allowing "zero users" is a trap.** It is tempting to allow `admins === 0` when `users === 0`. But then a lone admin who deletes their own account reopens `/admin/create-first-user` to anyone who finds it. Keep the strict rule.
- **Concurrent requests.** Two admins demote each other at the same moment in separate requests. Under Postgres's default READ COMMITTED, each transaction still sees the other admin, so both commit and none is left. Closing that gap needs a lock, such as `pg_advisory_xact_lock` on the transaction's connection, which Payload does not expose cleanly. With 1-3 admins in a group of about 10 this is theoretical, so I recommend accepting it and writing down the recovery: `pnpm payload run` a script, or `psql`, that sets `role = 'admin'` for one email.
- **A friendlier error.** The thrown error shows as a toast in the admin panel. If you later want a message on the field itself, add a `beforeChange` check as well, but keep `afterOperation` as the real guard.
- **No trash or versions on users.** Soft delete (`trash`) would be an `update` that sets `deletedAt` and should count as removal. We don't enable it, so it isn't covered.

## 5. Self-service editing

`adminOrSelf` in ecommerce ([adminOrSelf.ts](https://github.com/payloadcms/payload/blob/3.x/templates/ecommerce/src/access/adminOrSelf.ts)) and `adminsAndUser` in the auth example ([adminsAndUser.ts](https://github.com/payloadcms/payload/blob/3.x/examples/auth/src/collections/access/adminsAndUser.ts)) both return `true` for admins, `{ id: { equals: user.id } }` for others, and `false` when signed out. Both templates use it for `read` and `update`, with `delete: adminOnly`. **Ours is identical** (`src/access/roles.ts`). Ecommerce leaves `create` public (shop sign-up). We use `adminsOnly`, per 0004.

## 6. Role plugins

- Official 3.x plugins: cloud-storage, ecommerce, form-builder, import-export, mcp, multi-tenant, nested-docs, redirects, search, sentry, seo, stripe. **None for roles** (https://github.com/payloadcms/payload/tree/3.x/packages). `plugin-multi-tenant` gives per-tenant roles, which is not our problem.
- Community options: `payload-rbac-plugin` and `payload-gatekeeper` (a roles collection with permissions in the admin panel, https://npmjs.com/package/payload-gatekeeper), `payload-rbac` (v2-era imports, https://github.com/NouanceLabs/payload-rbac), and Better Auth bridges such as `@payload-auth/better-auth-plugin` (beta, https://npmjs.com/package/@payload-auth/better-auth-plugin). I did not evaluate their quality.
- **Verdict:** not worth it. Each adds a dependency and a roles collection for what is one `select` and three small functions. None of them advertises a last-admin guard (UNVERIFIED: not checked in their source).
