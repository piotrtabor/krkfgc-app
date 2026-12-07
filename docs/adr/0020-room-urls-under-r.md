# Room pages live under /r/{slug} on krkfgc.pl

The app is served at `krkfgc.pl`. Room pages are at `/r/{slug}/scoreboard`, `/r/{slug}/break` and `/r/{slug}/dashboard`. Members sign in at `/login`, and the room list and customization are under `/rooms`. Payload's admin panel stays at `/admin`. Members use it to manage the library and the theme list. Only admins can see the Members collection there (see 0024). `/` keeps redirecting to the Discord invite until the webpage exists. The prefix leaves the top level of the URL space for the future webpage, so room slugs never collide with pages like `/news` or with Payload's `/admin` and `/api`.

## Considered Options

- **Slugs at the root (`/{slug}/scoreboard`) with a reserved-word list.** Rejected: the list would have to grow with every webpage route.
- **A subdomain (`overlay.krkfgc.pl`).** Rejected: a second hostname, TLS certificate and login-cookie scope for no gain.
