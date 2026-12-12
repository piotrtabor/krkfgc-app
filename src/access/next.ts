const FALLBACK = '/rooms'
const LOCAL = 'http://local.invalid'

/**
 * Where to go after login: `next` if it is a path on this site, otherwise
 * /rooms, so a crafted link can't send a member to another site (0046).
 * The check parses `next` the way a browser would, which also catches
 * tricks such as `/\example.com` and hidden tabs that browsers read as `//`.
 */
export function safeNext(next: unknown): string {
  if (typeof next !== 'string' || !next.startsWith('/')) return FALLBACK
  let url: URL
  try {
    url = new URL(next, LOCAL)
  } catch {
    return FALLBACK
  }
  if (url.origin !== LOCAL) return FALLBACK
  return url.pathname + url.search + url.hash
}

/** The login page, set to come back to `path` afterwards (0046). */
export const loginPath = (path: string) => `/login?next=${encodeURIComponent(path)}`
