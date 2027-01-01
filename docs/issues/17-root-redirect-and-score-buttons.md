# 17 Root redirect on the test hostname, score buttons

Status: done
Covers: P9, D12
Depends on: 05

Feedback from the first event on `test.krkfgc.pl` (2026-12-19): members had to know the `/rooms` path, and typing scores on a phone is slow.

## What to build

- On any hostname other than `krkfgc.pl`, `/` redirects to `/rooms`, which sends a signed-out visitor to `/login` and back (M7). The hostname comes from `SITE_HOSTNAME` at runtime (0042). On `krkfgc.pl`, `/` stays a 404 until issue 15 sends it to Discord (P6).
- Plus and minus buttons next to each score on the dashboard's scoreboard tab, big enough for a finger. They change the draft like typing does, so DRAFT! and Save work as before. A score doesn't go below 0.

## Acceptance checks

- [x] On `test.krkfgc.pl`, `/` opens `/rooms` when signed in, and `/login` (then back to `/rooms`) when signed out.
- [x] On a phone, tapping + and − changes a score, shows DRAFT!, and Save puts the new score on the overlay.
- [x] − at 0 leaves the score at 0.

## Decisions

- **The `/` redirect is a route handler, `src/app/route.ts`** (2027-01-01), run per request (`force-dynamic`), so `SITE_HOSTNAME` is never frozen into the image (0042). It answers with a temporary redirect (307), which browsers don't remember. Without `SITE_HOSTNAME` (local development) `/` goes to `/rooms` too. Caddy was the alternative, but then local development has no redirect and the integration tests can't check it; `proxy.ts` is for logic that many URLs share.
- **The + and − buttons show in both layouts** (2027-01-01): the phone's plain form and the desktop preview. The user chose this over the plain form only; it also covers tablets held sideways, which are wide enough to get the preview.
- **On the desktop the buttons are a row under the preview** (2027-01-01), P1 on the left and P2 on the right. They can be finger-sized, and they stay put when the game changes. Rejected: buttons on the preview next to each score. They would move with each game's HUD layout, cover the screenshot, and could overlap the title or the logo.
- **The step rules are a draft reducer action, `stepScore`** (2027-01-01), next to `reset` and `swapNames`. It starts from the latest draft and keeps the score between 0 and 999, the most a save accepts. An empty score counts as 0: + makes it 1, − makes it 0. Working it out in the button would put the rules in the UI, where unit tests don't reach.
