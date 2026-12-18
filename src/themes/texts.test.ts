import { describe, expect, it } from 'vitest'

import { Tip } from './texts'

describe('Tip', () => {
  // The tips box holds five lines of DINish at 20px: 352 to 387 characters of
  // real tips, measured on the break overlay (issue 12).
  it('accepts a tip that fills the tips box', () => {
    expect(Tip.safeParse('a'.repeat(350)).success).toBe(true)
  })

  it('refuses a tip longer than the box holds', () => {
    const result = Tip.safeParse('a'.repeat(351))
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe('A tip is at most 350 characters')
  })
})
