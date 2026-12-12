/**
 * The visitor's IP: the last `X-Forwarded-For` entry, the one Caddy adds.
 * A client can send its own header, so earlier entries can't be trusted.
 * Without the header (local development, tests) every request is "unknown"
 * (0057).
 */
export function clientIp(headers: Headers): string {
  const last = headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()
  return last || 'unknown'
}
