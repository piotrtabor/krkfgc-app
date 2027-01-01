# The app runs on a test hostname until a planned cutover to krkfgc.pl

We own `krkfgc.pl` and manage its DNS. Today the domain points at a friend's server, which only redirects to the Discord invite. Until v1 is ready, the app is deployed to our Hetzner VPS under a different hostname for development and testing. Before the first event we point `krkfgc.pl`'s `A` record at the VPS. That cutover is a planned release step, with the app's `/` redirect to Discord (0020) already working on the test hostname, so the redirect never stops working.

The public hostname is configuration, not code. Payload's server URL, the Caddy site address and the overlay URLs shown on the rooms page all come from one setting. Moving to `krkfgc.pl` then needs only a config change and a DNS change, with no new build.

The VPS used to host a small hobby project; it was rebuilt from a fresh image (0043), so Caddy owns ports 80 and 443.

**Corrected 2027-01-01 (issue 17).** On the test hostname `/` goes to `/rooms`, not to Discord: after the first event, members asked not to need the path. The Discord redirect is built for `krkfgc.pl` in issue 15 and has to be deployed before the DNS change.

## Considered Options

- **Deploying straight to `krkfgc.pl` from the start.** Rejected: it would take over the working Discord redirect while the app is still unfinished.
- **A `krkfgc.pl` subdomain for testing (e.g. `test.krkfgc.pl`).** Left open here; the decision is only that testing doesn't use the apex domain. Later chosen: `test.krkfgc.pl` (0045).
