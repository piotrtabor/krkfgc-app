export type Verdict = { ok: true } | { ok: false; retryAfterS: number }

/**
 * At most `limit` attempts per key within any `windowMs`. Memory is the
 * store: the app is one process (0015), and a restart resetting the
 * counters is acceptable (0057).
 */
export class SlidingWindow {
  private readonly attempts = new Map<string, number[]>()
  private readonly limit: number
  private readonly windowMs: number
  private readonly now: () => number

  constructor(options: { limit: number; windowMs: number; now?: () => number }) {
    this.limit = options.limit
    this.windowMs = options.windowMs
    this.now = options.now ?? Date.now
  }

  /** Records an attempt, or refuses it without recording it. */
  hit(key: string): Verdict {
    const now = this.now()
    this.forgetOlderThan(now - this.windowMs)
    const times = this.attempts.get(key) ?? []
    if (times.length >= this.limit) {
      const retryAfterMs = times[0] + this.windowMs - now
      return { ok: false, retryAfterS: Math.ceil(retryAfterMs / 1000) }
    }
    times.push(now)
    this.attempts.set(key, times)
    return { ok: true }
  }

  /** Takes back the latest attempt, such as a login that succeeded (0057). */
  refund(key: string) {
    const times = this.attempts.get(key)
    if (!times) return
    times.pop()
    if (times.length === 0) this.attempts.delete(key)
  }

  /** Keys currently held, so tests can check that old ones are dropped. */
  get size() {
    return this.attempts.size
  }

  // Sweeping every key on each hit keeps memory bounded by recent traffic.
  // The map holds one entry per IP seen in the last window, so this is cheap.
  private forgetOlderThan(cutoff: number) {
    for (const [key, times] of this.attempts) {
      while (times.length > 0 && times[0] <= cutoff) times.shift()
      if (times.length === 0) this.attempts.delete(key)
    }
  }
}
