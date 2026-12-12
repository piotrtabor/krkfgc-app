<!-- cspell:words xact -->

# At least one admin remains, checked once per operation

Decided while reviewing PR #2 (2026-12-12). It narrows 0056.

Without an admin nobody can add members, and with no users at all `/admin` offers its create-first-user screen to anyone who finds it. Payload has nothing built in against this, and no official example covers it (`docs/research/payload-users-and-roles.md` section 4).

The users collection has one `afterOperation` hook for `delete`, `deleteByID`, `update` and `updateByID`. It counts the admins inside the operation's transaction and throws when none are left, so Payload rolls the whole operation back, a bulk one included. It covers `/admin`, `/api` and the Local API, with or without `overrideAccess`. So the last admin can't demote themselves or delete their own account either.

**Accepted:** two admins demoting or deleting each other at the same moment can both succeed, because each transaction still sees the other admin. Closing that needs a database lock; with a handful of admins it's not worth it. Recovery, on the server:

```sh
psql "$DATABASE_URL" -c "UPDATE users SET role = 'admin' WHERE email = 'someone@example.com'"
```

Tests empty the users table with `payload.db.deleteMany`, which runs no hooks, instead of a bypass flag in production code.

## Considered Options

- **`beforeDelete` and `beforeChange` checks per account.** Rejected: in a bulk action Payload runs each account's hooks in parallel and only collects their errors, so the rest of the bulk action still commits.
- **A database lock (`pg_advisory_xact_lock`) to close the race.** Rejected for now: Payload doesn't expose the transaction's connection cleanly, and the race needs two admins acting within milliseconds.
- **Allowing zero users, so the last admin can leave.** Rejected: create-first-user would open to anyone.
