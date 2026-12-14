import { describe, expect, it } from 'vitest'

import { formatTimeAgo } from './timeAgo'

const at = '2026-12-14T18:00:00.000Z'
const later = (ms: number) => Date.parse(at) + ms

describe('formatTimeAgo', () => {
  it.each([
    [0, 'just now'],
    [9_999, 'just now'],
    [10_000, '10 s ago'],
    [59_999, '59 s ago'],
    [60_000, '1 min ago'],
    [59 * 60_000 + 59_999, '59 min ago'],
    [60 * 60_000, '1 h ago'],
    [23 * 3_600_000 + 3_599_999, '23 h ago'],
    [24 * 3_600_000, '1 d ago'],
    [9 * 86_400_000, '9 d ago'],
  ])('%i ms after the save reads "%s"', (ms, text) => {
    expect(formatTimeAgo(at, later(ms))).toBe(text)
  })

  it('reads "just now" when the browser clock is behind the server', () => {
    expect(formatTimeAgo(at, later(-30_000))).toBe('just now')
  })
})
