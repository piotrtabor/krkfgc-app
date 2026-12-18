/** Nearest-rank percentiles: each one is a value that was measured. */
export function summarize(values: number[]) {
  if (values.length === 0) return { count: 0, p50: null, p95: null, max: null }
  const sorted = [...values].sort((a, b) => a - b)
  const rank = (p: number) => sorted[Math.ceil((p / 100) * sorted.length) - 1]
  return { count: sorted.length, p50: rank(50), p95: rank(95), max: sorted.at(-1)! }
}
