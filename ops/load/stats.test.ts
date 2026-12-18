import { describe, expect, it } from 'vitest'

import { summarize } from './stats'

describe('summarize', () => {
  it('gives count, median, 95th percentile and max', () => {
    const values = Array.from({ length: 100 }, (_, i) => i + 1) // 1..100
    expect(summarize(values)).toEqual({ count: 100, p50: 50, p95: 95, max: 100 })
  })

  it('is empty for no values', () => {
    expect(summarize([])).toEqual({ count: 0, p50: null, p95: null, max: null })
  })
})
