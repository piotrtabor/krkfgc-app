# 17 Root redirect on the test hostname, score buttons

Status: todo
Covers: P9, D12
Depends on: 05

Feedback from the first event on `test.krkfgc.pl` (2026-12-19): members had to know the `/rooms` path, and typing scores on a phone is slow.

## What to build

- On any hostname other than `krkfgc.pl`, `/` redirects to `/rooms`, which sends a signed-out visitor to `/login` and back (M7). The hostname comes from `SITE_HOSTNAME` at runtime (0042). On `krkfgc.pl`, `/` stays a 404 until issue 15 sends it to Discord (P6).
- Plus and minus buttons next to each score on the dashboard's scoreboard tab, big enough for a finger. They change the draft like typing does, so DRAFT! and Save work as before. A score doesn't go below 0.

## Acceptance checks

- [ ] On `test.krkfgc.pl`, `/` opens `/rooms` when signed in, and `/login` (then back to `/rooms`) when signed out.
- [ ] On a phone, tapping + and − changes a score, shows DRAFT!, and Save puts the new score on the overlay.
- [ ] − at 0 leaves the score at 0.
