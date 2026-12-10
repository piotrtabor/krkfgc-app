# The test hostname is test.krkfgc.pl

ADR 0042 left the test hostname open. It is `test.krkfgc.pl`: one `A` record pointing at the VPS. We own the domain and manage its DNS, so we add the record ourselves. Caddy gets a normal Let's Encrypt certificate for it. The apex `krkfgc.pl` keeps pointing at the friend's redirect server until the cutover (X6).

The record has to be in place before the first deploy, so it is a step in the deploy issue (`docs/issues/03-deploy-to-test-hostname.md`, 0049).

## Considered Options

- **A domain the user already owns.** Rejected: `test.krkfgc.pl` is already ours, keeps the app under the club's domain, and adds nothing else to manage.
- **`<vps-ip>.sslip.io`.** Rejected: it depends on a third-party DNS service, the URL is hard to read and share, and the name changes if the VPS IP changes.
