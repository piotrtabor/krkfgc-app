# 18 Invite and reset links

Status: todo
Covers: M8
Depends on: 02

Members choose their own password, and a lost password doesn't need an admin to pick a new one. There is still no email (M1, 0004): an admin makes a one-time link and sends it to the member, for example on Discord. Asked for by the user 2026-12-20, after a bulk add of members for the first event.

## What to build

- An admin-only command that makes a one-time link to set a password, with Payload's password-reset token and no email sent. A reset link lasts 1 hour; an invite link lasts 7 days.
- A "Make link" button on a member's page in `/admin`, with a copy button. If a button there is awkward, it goes on a members' page instead.
- Inviting: an admin creates the member with a random password nobody knows, then makes the link.
- The set-password page: Payload's `/admin/reset/<token>` if it takes the longer expiry and looks right, else a small page of our own under the members' pages.
- After setting the password, the member is signed in or sent to `/login`.

## Acceptance checks

- [x] Only an admin can make a link; a member's request is refused.
- [x] A link sets the password once; opened again, or after it expires, it says the link is no longer valid.
- [x] Making a new link makes the old one invalid.
- [x] E2E: an admin invites a new member, the link sets a password, and the member signs in and sees `/rooms`.
- [ ] The user invites a real new member (Lucid) on `test.krkfgc.pl` this way: the final manual check before launch.

## Decisions

- **The set-password page is our own, `/set-password/<token>`** (2027-01-01), a members' page that looks like `/login`. It says at once when a link is no longer valid, shows whose account it is, and ends in `/rooms`. Rejected: Payload's `/admin/reset/<token>`. It takes the 7-day expiry, but it shows the form for an expired link and fails only on submit, ends in `/admin`, and shows "already logged in" instead of the form to anyone with a session.
- **The "Make link" button is on the member's page in `/admin`** (2027-01-01), a `ui` field (no database column) whose component calls a server action over the command. Admins already create and manage members there, so creating, making the link and copying it happen on one screen. Rejected: an admins-only `/members` page of ours, which is easier on a phone but splits managing members over two places. The user accepts that admin work is desktop first, and that a big Payload upgrade may need a fix in this component.
- **The admin picks the kind of link, with two buttons** (2027-01-01): "Invite link (7 days)" and "Reset link (1 hour)". Payload doesn't record whether a member has ever chosen a password. Rejected: a `passwordSetAt` field that decides it. It needs a migration, counts every bulk-added member as new, and stores what the admin already knows. A wrong click costs little: a new link replaces the old one.
- **A "Random password" button on the create screen fills in the placeholder password** (2027-01-01). Payload's create form insists on a password typed twice, and a weak one would leave the account open to guessing until the invite is used. The password is made in the browser and never shown. Rejected: the admin typing one (relies on everyone doing it well), and replacing the password when an invite link is made (a wrong click on "Invite" would stop an existing member's password from working).
- **Payload's `POST /api/users/forgot-password` refuses every call from the web** (2027-01-01), in a `beforeOperation` hook on Users that lets only the Local API through. The route is public, so anyone who knew a member's email could replace the token and break a link already sent. Rejected: letting admins call it (it never returns the token and there is no email, so it could only break a link), and a rate limit (one call is enough).
- **A password has at least 8 characters, everywhere one is set** (2027-01-01): on our page and in `/admin`, checked in a `beforeOperation` hook on Users. Payload's own minimum is 3. Signing in isn't checked, so a shorter existing password works until it is changed. No rules about digits or symbols. Rejected: 12 (more reset links for people without a password manager; the lockout already slows guessing) and keeping 3.
- **Setting the password signs the member in and opens `/rooms`** (2027-01-01), with the session Payload's `resetPassword` starts. They have just proved they hold the link, so typing the password again adds no security. Payload signs the member out everywhere else. Rejected: sending them to `/login`, which adds a step and throws that session away.
- **Making a link only checks the session, without extending it** (2027-01-02), unlike our other server actions (0055). Extending it sets a cookie, Next.js then re-renders the page, and Payload's form loses the admin's unsaved edits. Found in the code review.
- **`/admin/forgot` redirects to `/login`, which says to ask an admin** (2027-01-02). Payload's form there ignores our refusal and says an email was sent, so a member would wait for one that never comes. Found in the code review. Rejected: our own screen in its place (one more custom Payload screen, and `/login` still wouldn't say what to do), and leaving it.
