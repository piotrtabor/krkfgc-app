type Env = Record<string, string | undefined>

// SITE_HOSTNAME is the one place the public hostname lives: Caddy, Payload
// and the overlay URLs all read it (0042). Read it only in server code that
// runs at startup or per request, never in next.config.ts or a NEXT_PUBLIC_
// var: those are frozen into the image at build time, and the cutover to
// krkfgc.pl must not need a new build.

/** An absolute URL on the public site, such as an overlay URL for OBS. */
export function siteUrl(path: string, env: Env = process.env) {
  return (serverUrl(env) ?? 'http://localhost:3000') + path
}

/**
 * Payload's `serverURL`. Unset in development, so Payload builds its links
 * from each request and /admin also works through the phone tunnel.
 */
export function serverUrl(env: Env = process.env) {
  return env.SITE_HOSTNAME ? `https://${env.SITE_HOSTNAME}` : undefined
}
