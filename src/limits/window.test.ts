import { describe, expect, it } from 'vitest'

import { SlidingWindow } from './window'

const MINUTE = 60_000

function setup(limit = 3, windowMs = 15 * MINUTE) {
  let time = 0
  const window = new SlidingWindow({ limit, windowMs, now: () => time })
  return { window, advance: (ms: number) => (time += ms) }
}

describe('SlidingWindow', () => {
  it('allows up to the limit, then refuses with the seconds until a slot frees', () => {
    const { window, advance } = setup()
    expect(window.hit('a')).toEqual({ ok: true })
    advance(MINUTE)
    expect(window.hit('a')).toEqual({ ok: true })
    expect(window.hit('a')).toEqual({ ok: true })
    // The oldest attempt leaves the window 14 minutes from now.
    expect(window.hit('a')).toEqual({ ok: false, retryAfterS: 14 * 60 })
  })

  it('does not record a refused attempt', () => {
    const { window, advance } = setup(1, MINUTE)
    window.hit('a')
    expect(window.hit('a').ok).toBe(false)
    advance(MINUTE)
    // Only the first attempt was recorded, and it has left the window.
    expect(window.hit('a')).toEqual({ ok: true })
  })

  it('keeps keys apart', () => {
    const { window } = setup(1)
    window.hit('a')
    expect(window.hit('b')).toEqual({ ok: true })
  })

  it('refund takes back the latest attempt', () => {
    const { window } = setup(2)
    window.hit('a')
    window.hit('a')
    window.refund('a')
    expect(window.hit('a')).toEqual({ ok: true })
    expect(window.hit('a').ok).toBe(false)
  })

  it('refund on an unknown key does nothing', () => {
    const { window } = setup(1)
    window.refund('nobody')
    expect(window.hit('nobody')).toEqual({ ok: true })
  })

  it('forgets keys whose attempts have all left the window', () => {
    const { window, advance } = setup(1, MINUTE)
    window.hit('a')
    advance(MINUTE)
    window.hit('b')
    expect(window.size).toBe(1)
  })
})
