# One role field; the first account is always an admin

Decided while starting issue 02 (2026-12-12). It puts 0004's two roles into the users collection.

Each user has a single `role` select, `admin` or `member`, defaulting to `member`. It is saved into the session token (`saveToJWT`), so access checks don't need a database read.

Two rules keep it safe:

- **Only an admin can set or change a role.** The field has its own `create` and `update` access. Without it, a member could edit their own account (which Payload allows, so members can change their password) and make themselves an admin.
- **The first account is an admin.** Payload's create-first-user screen skips access rules, and the role would default to `member`. That would leave one account and nobody able to create members. A `beforeChange` hook sets `role: 'admin'` when the users collection is empty.

Each user also has a required `displayName`, set by the admin who creates the account (M3).

## Considered Options

- **A `roles` array (multi-select), as in Payload's examples.** Rejected: an admin is already a member, so with two roles a list only adds invalid states (no roles, or both).
- **Making the first admin from the seed script.** Rejected: the seed would need an admin password, and 0004 already chose the create-first-user screen.
