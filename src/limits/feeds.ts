import type { Audience } from '@/rooms/snapshot'

/** The numbers from 0016. */
export const FEEDS_PER_ROOM = 30
export const OVERLAY_FEEDS_PER_IP = 20

type Counts = { byRoom: Map<string, number>; overlaysByIp: Map<string, number> }

// On globalThis, like Room broadcast's registry: the overlay and dashboard
// feed routes are bundled separately, and both must see the same counts.
const countsKey = Symbol.for('krkfgc.feedCounts')
const globalWithCounts = globalThis as typeof globalThis & { [countsKey]?: Counts }
const counts: Counts = (globalWithCounts[countsKey] ??= {
  byRoom: new Map(),
  overlaysByIp: new Map(),
})

const add = (map: Map<string, number>, key: string, by: number) => {
  const next = (map.get(key) ?? 0) + by
  if (next > 0) map.set(key, next)
  else map.delete(key)
}

/**
 * Takes a feed slot, or answers `busy`. Every feed counts toward its room;
 * only public overlay feeds count toward their IP, because a venue shares
 * one IP and dashboards need a sign-in (issue 08, Decisions). The returned
 * `release` gives the slot back, once.
 */
export function acquireFeed({
  slug,
  ip,
  audience,
}: {
  slug: string
  ip: string
  audience: Audience
}): (() => void) | 'busy' {
  const perIp = audience === 'overlay'
  if ((counts.byRoom.get(slug) ?? 0) >= FEEDS_PER_ROOM) return 'busy'
  if (perIp && (counts.overlaysByIp.get(ip) ?? 0) >= OVERLAY_FEEDS_PER_IP) return 'busy'

  add(counts.byRoom, slug, 1)
  if (perIp) add(counts.overlaysByIp, ip, 1)
  let released = false
  return () => {
    if (released) return
    released = true
    add(counts.byRoom, slug, -1)
    if (perIp) add(counts.overlaysByIp, ip, -1)
  }
}
