# Login limits: Payload's lockout plus a per-IP limit in auth hooks

Decided while starting issue 02 (2026-12-12). It implements the login limits of 0016 and 0030.

There are two layers, as OWASP recommends (a per-account counter first, IP limits as one more layer):

1. **Account lockout**, Payload's own setting: `maxLoginAttempts: 10`, `lockTime: 10 minutes`. It works no matter how many IPs the guesses come from.
2. **Per-IP limit**: 10 **failed** logins per IP in 15 minutes. Successful logins don't count, because a venue shares one IP (0016). Ten members signing in at the start of an event must not block the eleventh.

The per-IP limit lives in two hooks on the users collection:

- `beforeOperation` (operation `login`) records an attempt for the client IP, or refuses with a 429 once the IP has 10 in the window. It runs before the password check, so a refused request never tests a password.
- `afterLogin` refunds the attempt when the password was right. What's left in the window is the failures.

Payload 3 has no rate limiter. The v3 migration guide lists its removal and says it is "now only available if using custom server and using express or similar". Every login path runs the same `loginOperation`: our `/login` page (Local API), the `/admin` login screen and `POST /api/users/login` (REST). `loginOperation` calls both hooks. **The docs don't promise this; Payload's source (3.95) shows it.** A proof of concept confirmed it on both the REST and the Local API path, and failed with the hook switched off. Integration tests through both paths guard it, so a Payload upgrade that changes this breaks CI, not production.

The client IP is the **last** entry of `X-Forwarded-For`, the one Caddy adds. A client can fake the earlier entries. Without the header (local development, tests) every request counts as one IP, `unknown`. Counters live in memory, so a restart resets them (0015).

## Considered Options

- **Checking only in our `/login` server action.** Rejected: `/admin` and `/api/users/login` would be unlimited.
- **Counting every attempt, successful or not.** Rejected: members signing in together at a venue would lock each other out.
- **Counting failures in the `afterError` hook.** Rejected: Payload runs it only for REST requests, so `/login` failures would go uncounted.
- **Caddy's rate-limit plugin, or a limit in the Next.js proxy.** Rejected in 0016 (unofficial plugin, custom build). A proxy would have to recognize every login path, including server actions, which post to the page's own URL.
