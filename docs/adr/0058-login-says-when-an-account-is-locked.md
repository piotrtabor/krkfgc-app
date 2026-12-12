# /login says when an account is locked

Decided while building issue 02 (2026-12-12).

`/login` tells a member when their account is locked: "This account is locked for 10 minutes after too many failed logins. Wait, or ask an admin to unlock it." A wrong password and an unknown email still get the same answer, "Wrong email or password."

Only a real account can be locked, so the message lets someone learn which emails have accounts (user enumeration). We accept that:

- Payload reveals the same thing more cheaply. `POST /api/users/login` returns its own "locked" error. And an unknown email is answered right after the database lookup, while a real one first has its password hashed (PBKDF2, 600,000 rounds), so response time alone tells them apart, in one request per email and without locking anyone.
- The probe through `/login` costs 10 failed logins per email, uses up that IP's limit (0057) and locks the real member out, who would notice.
- About 10 community members have accounts, and their emails aren't secret.
- Hiding it would confuse a locked member who types the right password, mid-event.

If self-registration ever opens, closing enumeration properly becomes a new decision.

## Considered Options

- **One combined message for wrong credentials and a locked account.** Rejected: it hides the lock on `/login` only, the cheaper channels above remain, and members get a vaguer message.
- **Closing every channel**: rewriting the REST error and adding a fake password check for unknown emails to even out the timing. Rejected: custom security code to maintain, for little gain at this size.
