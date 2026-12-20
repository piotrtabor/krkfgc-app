# 15 Launch

Status: todo
Covers: P6, X4, X5, X6
Depends on: all other issues

Move to `krkfgc.pl` and prepare the stations for the first event.

## What to build

- Plan B: how to run the old local overlay app on a station if the VPS is unreachable. It stays documented for one release cycle (0014).
- A pre-event checklist: each station opens its overlays early and checks they update (0014).
- On `krkfgc.pl`, `/` redirects to the KRK FGC Discord invite (the user gives the invite URL). On any other hostname, such as `test.krkfgc.pl`, `/` redirects to `/rooms`, which sends a signed-out visitor to `/login` (M7). Until this is built, `/` is a 404.
- Short links on `krkfgc.pl` (the user asked 2026-12-20; they can't be forgotten): at least the Linktree and the Zrzutka fundraiser. Today `krkfgc.pl` points at a friend's redirect server, so first list every redirect it serves now: each one the app doesn't take over breaks at the DNS change. The user gives each path and its target URL.
- The cutover: set the hostname setting to `krkfgc.pl` and deploy, then point `krkfgc.pl`'s `A` record from the friend's redirect server to the VPS (0042).
- Before the cutover, empty the production database (tell the user first), so the startup seed runs once with everything issues 07–11 added to the seed: the real tips and the library's images (issue 03's startup seed only fills an empty library). Then create the first admin from `FIRST_ADMIN_*` again.

## Acceptance checks

- [ ] Plan B and the checklist are in the repo, and someone other than the author has followed them once.
- [ ] After the DNS change, `https://krkfgc.pl/` redirects to the Discord invite with a valid certificate, and `https://krkfgc.pl/rooms` works.
- [ ] Every redirect the friend's server served before the DNS change works on `krkfgc.pl` afterwards, including the Linktree and Zrzutka links.
- [ ] The cutover happens before the first event, not during it (0023).

## Decisions

- 2026-12-20, after the first event on `test.krkfgc.pl`: `/` redirects to `/rooms` on the test hostname, so members don't need to know the path. On `krkfgc.pl` it still goes to Discord, as 0020 decided. The user chose this over sending `/` to `/rooms` on `krkfgc.pl` too. The choice reads `SITE_HOSTNAME` at runtime (0042).
