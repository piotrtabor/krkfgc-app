# Admins accept members; accounts are created by an admin

Narrowed by issue 18: the temporary password is now a random placeholder, and the admin sends the member a one-time link to set their own. A member who forgets their password gets such a link too. There is still no email.

Members belong to two roles, `admin` and `member`. Only admins create, promote or remove members. An admin creates each account in Payload's admin panel with a temporary password. There is no self-registration and no email: a member who forgets their password asks an admin. The first admin comes from Payload's create-first-user screen. The `member` role has no extra rules in v1. It exists so later permissions have somewhere to go.

Payload has no "disable registration" switch, and by default any signed-in account can create users. So the users collection's `create` access must check the admin role. This is easy to miss.

## Considered Options

- **Any member can invite.** Rejected: we want a small, deliberate gatekeeper group.
- **An email provider for invites and password resets.** Deferred: one more account, DNS setup and secret for about 10 people.
- **Discord login.** Deferred: it fits the community, but Payload has no official OAuth/Discord plugin (see `docs/research/payload-v3.md`), so it would be custom auth code.
