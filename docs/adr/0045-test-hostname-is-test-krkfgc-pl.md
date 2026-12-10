# The test hostname is test.krkfgc.pl

ADR 0042 left the test hostname open. It is `test.krkfgc.pl`: one `A` record on the friend's DNS server, pointing at the VPS. Caddy gets a normal Let's Encrypt certificate for it. The apex `krkfgc.pl` keeps pointing at the friend's redirect server until the cutover (X6).

Adding the record is a request to the friend, not something we can do ourselves. It has to be in place before the first deploy, so it is a step in the first slice's issue.

## Considered Options

- **A domain the user already owns.** Not chosen: it would avoid waiting on the friend, but `test.krkfgc.pl` keeps the app under the club's own domain and needs nothing else to manage.
- **`<vps-ip>.sslip.io`.** Rejected: it depends on a third-party DNS service, the URL is hard to read and share, and the name changes if the VPS IP changes.
