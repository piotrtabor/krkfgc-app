import { SlidingWindow, type Verdict } from './window'

export { clientIp } from './clientIp'
export { acquireFeed } from './feeds'
export type { Verdict }

// The numbers from 0016.
const buckets = {
  /** Failed logins per IP; successful ones are refunded (0057). */
  login: new SlidingWindow({ limit: 10, windowMs: 15 * 60_000 }),
  /** Dashboard saves per member, every attempt counted. */
  save: new SlidingWindow({ limit: 60, windowMs: 60_000 }),
}

export type Bucket = keyof typeof buckets

export function rateLimit(bucket: Bucket, key: string): Verdict {
  return buckets[bucket].hit(key)
}

export function refund(bucket: Bucket, key: string) {
  buckets[bucket].refund(key)
}
