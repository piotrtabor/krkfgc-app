type Save = { savedAt: number; waiting: Set<number> }

/**
 * Which overlay feeds have received each save (issue 14). A save is
 * expected on the feeds open in its room when it was made, once each; a
 * feed that reconnects later is a new feed and isn't expected. A save not
 * seen on a feed within the timeout counts as missed there.
 */
export class Deliveries {
  private pending = new Map<string, Save>()
  readonly latencies: number[] = []
  missed = 0

  constructor(private readonly timeoutMs: number) {}

  sent(slug: string, score: number, savedAt: number, feedIds: Iterable<number>) {
    this.pending.set(`${slug}:${score}`, { savedAt, waiting: new Set(feedIds) })
  }

  /** The latency in ms if this feed was waiting for this save, else null. */
  arrived(feedId: number, slug: string, score: number, now: number): number | null {
    const save = this.pending.get(`${slug}:${score}`)
    if (!save?.waiting.delete(feedId)) return null
    const ms = now - save.savedAt
    this.latencies.push(ms)
    return ms
  }

  /** A save that failed sends nothing, so nothing is missed. */
  cancel(slug: string, score: number) {
    this.pending.delete(`${slug}:${score}`)
  }

  settle(now: number) {
    for (const [key, save] of this.pending) {
      if (now - save.savedAt < this.timeoutMs) continue
      this.missed += save.waiting.size
      this.pending.delete(key)
    }
  }
}
