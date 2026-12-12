# 15 Launch

Status: todo
Covers: P6, X4, X5, X6
Depends on: all other issues

Move to `krkfgc.pl` and prepare the stations for the first event.

## What to build

- Plan B: how to run the old local overlay app on a station if the VPS is unreachable. It stays documented for one release cycle (0014).
- A pre-event checklist: each station opens its overlays early and checks they update (0014).
- `/` redirects to the KRK FGC Discord invite (the user gives the invite URL). Until then `/` is a 404 on purpose, also on `test.krkfgc.pl`.
- The cutover: set the hostname setting to `krkfgc.pl` and deploy, then point `krkfgc.pl`'s `A` record from the friend's redirect server to the VPS (0042).

## Acceptance checks

- [ ] Plan B and the checklist are in the repo, and someone other than the author has followed them once.
- [ ] After the DNS change, `https://krkfgc.pl/` redirects to the Discord invite with a valid certificate, and `https://krkfgc.pl/rooms` works.
- [ ] The cutover happens before the first event, not during it (0023).
