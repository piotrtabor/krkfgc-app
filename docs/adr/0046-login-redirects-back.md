# Signed-out visitors go to /login and back

When a signed-out visitor opens a members' page (`/rooms`, customization, a dashboard), the server redirects to `/login?next=<path>`. After a successful login the member lands on `next`, so a bookmarked dashboard link works in one step. `next` is accepted only when it is a path on our own site (it starts with a single `/`); anything else falls back to `/rooms`. This blocks open redirects, where a crafted link would send someone to another site after login.

This is PRD requirement M7.

## Considered Options

- **Always land on `/rooms` after login.** Rejected: a commentator with a bookmarked dashboard link would have to find the room again every time their session expired.
- **Show an error page instead of redirecting.** Rejected: it adds a step and tells the visitor nothing they can act on.
