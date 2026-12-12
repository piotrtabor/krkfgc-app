# 02 Members and sign-in

Status: done
Covers: M1, M2, M3, M4, M5, M6, M7
Depends on: 01

Only members can change a room. This replaces 01's `devMember()` with the real signed-in member, so 03 can put the app on the internet safely.

## What to build

- The users collection with roles (admin, member) and a display name. `create` access checks the admin role; the first admin comes from Payload's create-first-user screen (0004). The collection is visible only to admins in `/admin` (0024).
- Members & access: `currentMember(headers)` (checks only), `memberOrLogin(path)` for pages, and `actingMember()` for server actions, which also extends the session (0055); `adminsOnly`, `membersOnly`.
- `/login` with email and password. No self-registration, no email.
- Sessions last 3 days; every save extends them (0030, 0055).
- Lockout: 10 failed logins lock the account for 10 minutes. Limits: the `login` bucket, 10 attempts per IP per 15 minutes (0016, 0030).
- `/rooms`, customization and dashboard pages redirect a signed-out visitor to `/login?next=<path>` and back after login. `next` must be a local path, otherwise `/rooms` (0046).
- Room commands use the signed-in member as the actor and return `unauthenticated` without one.

## Acceptance checks

- [x] A signed-out visitor to `/r/{slug}/dashboard` lands on `/login`, signs in, and is back on that dashboard.
- [x] `/login?next=https://example.com` lands on `/rooms` after login.
- [x] A member who isn't an admin can't see or create members in `/admin`; an admin can.
- [x] The 11th failed login within the window is refused.
- [x] The overlay pages and the overlay feed still work without signing in (0002).
- [x] Integration tests: a save without a member returns `unauthenticated`; a member can't create users through `/api`.

## Decisions

Made while building this issue; too small for an ADR (`docs/adr/README.md`).

- **`/login` says when an account is locked.** Only a real account can be locked, so this reveals which emails have accounts. Accepted: Payload already reveals it more cheaply (`POST /api/users/login` returns its own "locked" error, and an unknown email answers faster because no password is hashed), there are about 10 members, and a locked member typing the right password must not be told it's wrong. Rejected: one combined message (hides it on `/login` only), and closing every channel (custom security code for little gain). Revisit if self-registration ever opens.
- **The first-admin rule applies to any first account**, including the e2e member seeded into an empty CI database. Limiting it to the create-first-user screen would mean detecting that request, for no gain outside test databases.
- **A "Sign out" button on `/rooms`** (the user's request; the issue didn't ask for one). It's a form that POSTs, styled as a link, never a plain link: Next.js prefetches links, and another site could trigger a sign-out URL. Signing out ends that session on the server, so a copied token stops working; the member's other devices stay signed in.
- **The session cookie is always `Secure`** (found in review: Payload's default is off). No switch for development: browsers accept `Secure` cookies on `http://localhost`, and phones test through an HTTPS tunnel (AGENTS.md, "Testing on a phone"). Rejected: `NODE_ENV === 'production'`, which says how the app was built, not whether it's served over HTTPS.
- **`/login` keeps the email after a failed sign-in** (found in review): React resets a form after its action runs, so the action returns the email.
