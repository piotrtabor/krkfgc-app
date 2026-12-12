# Saves extend the session; page loads only check it

Decided while starting issue 02 (2026-12-12). This narrows 0030, which said every dashboard or customization request extends the session.

What 0030 actually needs is that a member who is using the app is never logged out mid-event. Extending the session on every save meets that need. Sessions still last 3 days (0030).

Next.js doesn't let a page set a cookie while it renders. Only server actions, route handlers and the proxy can. So:

- Members' pages only check the session. A signed-out visitor is redirected to `/login?next=<path>` (0046).
- Server actions (every save, creating a room, and later customization saves) check the session and extend it. Payload's refresh issues a new token and moves the session's expiry 3 days ahead.

A member whose token expires between loading a page and saving gets the sign-in dialog, and the draft is kept (0030, PRD D8).

## Considered Options

- **A proxy (`src/proxy.ts`) that extends the session on every matching request.** Rejected: it adds a layer that runs before every page, which is easy to forget when reading the code. Each page load would also write to the users table, because Payload keeps each session's expiry on the user row. During an event, saves happen often enough to keep sessions alive.
- **Extending the session from the browser after a page loads** (a client component calls a server action on mount). Rejected: it needs an effect on every page, and saves already cover the need.
