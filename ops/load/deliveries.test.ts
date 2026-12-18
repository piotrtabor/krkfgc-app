import { describe, expect, it } from 'vitest'

import { Deliveries } from './deliveries'

describe('Deliveries', () => {
  it('times each open feed once, however often the snapshot arrives', () => {
    const d = new Deliveries(10_000)
    d.sent('load-01', 5, 1_000, [1, 2])
    expect(d.arrived(1, 'load-01', 5, 1_100)).toBe(100)
    expect(d.arrived(1, 'load-01', 5, 1_150)).toBeNull()
    d.settle(20_000)
    expect(d.missed).toBe(1) // feed 2 never got it
    expect(d.latencies).toEqual([100])
  })

  it("ignores a feed that wasn't open at the save", () => {
    const d = new Deliveries(10_000)
    d.sent('load-01', 5, 1_000, [1])
    expect(d.arrived(3, 'load-01', 5, 1_100)).toBeNull()
  })

  it('counts a miss only after the timeout', () => {
    const d = new Deliveries(10_000)
    d.sent('load-01', 5, 1_000, [1])
    d.settle(10_999)
    expect(d.missed).toBe(0)
    d.settle(11_000)
    expect(d.missed).toBe(1)
  })

  it("doesn't count a failed save's deliveries as missed", () => {
    const d = new Deliveries(10_000)
    d.sent('load-01', 5, 1_000, [1, 2])
    d.cancel('load-01', 5)
    d.settle(20_000)
    expect(d.missed).toBe(0)
  })
})
