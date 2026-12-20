# 15 Launch

Status: todo
Covers: P6, X4, X5, X6
Depends on: all other issues (17 and 18 too)

Move to `krkfgc.pl` and prepare the stations for the first event.

## What to build

- Plan B: how to run the old local overlay app on a station if the VPS is unreachable. It stays documented for one release cycle (0014).
- A pre-event checklist: each station opens its overlays early and checks they update (0014).
- On `krkfgc.pl`, `/` redirects to the KRK FGC Discord invite (the user gives the invite URL). On `test.krkfgc.pl`, `/` goes to `/rooms` (issue 17).
- Short links on `krkfgc.pl` (the user asked 2026-12-20; they can't be forgotten). Today `krkfgc.pl` points at a friend's redirect server; each redirect the app doesn't take over breaks at the DNS change. The friend's Apache config (received 2026-12-20) serves these, as temporary (302) redirects:

  | Path       | Target                                                         |
  | ---------- | -------------------------------------------------------------- |
  | `/donate`  | `https://zrzutka.pl/w58r5g`                                    |
  | `/sticker` | `https://zrzutka.pl/w58r5g/award/6tct74/sticker-krk-fgc`       |
  | `/poster`  | `https://zrzutka.pl/w58r5g/award/nutpye/event-poster-krk-fgc`  |
  | `/`        | `https://discord.gg/kBtzuBxsuB`                                |
  | `/links`   | `https://linktr.ee/krkfgc` (new, the user's choice 2026-12-20) |

  Notes from reading it:

  - It serves `www.krkfgc.pl` as well as `krkfgc.pl`. The cutover needs `www` too: its DNS record, its certificate in Caddy, and a redirect from `www` to `krkfgc.pl`.
  - Apache's `Redirect /` matches every path and keeps the rest of it: `/rooms` goes to `https://discord.gg/kBtzuBxsuB/rooms`. Only `/` itself needs to keep working; other paths belong to the app.
  - `RedirectMatch /donate` has no `^` or `$`, so it also matches `/x/donate` and `/donates`. Exact paths are enough.

- The cutover: set the hostname setting to `krkfgc.pl` and deploy, then point `krkfgc.pl`'s `A` record from the friend's redirect server to the VPS (0042).
- Don't empty the production database at the cutover, as planned before: since the first event (2026-12-19) it holds real members, and maybe rooms and library edits. Decide with the user how the real tips and the library's images reach it (issue 03's startup seed only fills an empty library), for example a seed step that adds only what is missing. Tell the user before anything touches production data.

## Acceptance checks

- [ ] Plan B and the checklist are in the repo, and someone other than the author has followed them once.
- [ ] After the DNS change, `https://krkfgc.pl/` redirects to the Discord invite with a valid certificate, and `https://krkfgc.pl/rooms` works.
- [ ] Every redirect the friend's server served before the DNS change works on `krkfgc.pl` afterwards (`/donate`, `/sticker`, `/poster`, `/`), `/links` goes to the Linktree,, and `https://www.krkfgc.pl/` redirects to `https://krkfgc.pl/` with a valid certificate.
- [ ] The cutover happens before the first event, not during it (0023).

## Decisions

- 2026-12-20, after the first event on `test.krkfgc.pl`: `/` redirects to `/rooms` on the test hostname, so members don't need to know the path. On `krkfgc.pl` it still goes to Discord, as 0020 decided. The user chose this over sending `/` to `/rooms` on `krkfgc.pl` too. The choice reads `SITE_HOSTNAME` at runtime (0042).
