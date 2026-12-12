# Member sessions last 3 days and are refreshed by use

Narrowed by 0055: saves extend the session; page loads only check it.

`tokenExpiration` is set explicitly to 3 days, and every dashboard or customization request extends it. Payload's docs give no default, only an example of 2 hours, so we can't rely on one. A member who is active during an event is never logged out mid-event. If a session does expire, Save keeps the draft and opens a sign-in dialog. After signing in, the member saves again and nothing is lost. An account is locked for 10 minutes after 10 failed logins. This comes on top of the per-IP login limit (0016).

## Considered Options

- **A 2-hour session.** Rejected: an event lasts all day, and a failed save while scores are live is the worst possible moment.
- **7 days.** Rejected as longer than needed: 3 days covers a weekend event.
