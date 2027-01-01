// SITE_HOSTNAME must be read per request: a prerendered answer would be
// frozen into the image at build time (0042).
export const dynamic = 'force-dynamic'

/**
 * Members open the test hostname without knowing the /rooms path (P9). On
 * krkfgc.pl, `/` belongs to the public site (0020).
 */
export function GET() {
  if (process.env.SITE_HOSTNAME === 'krkfgc.pl') return new Response('Not found', { status: 404 })
  // Temporary, so browsers don't remember it. A relative Location keeps the
  // address the visitor used, such as the phone tunnel's.
  return new Response(null, { status: 307, headers: { Location: '/rooms' } })
}
