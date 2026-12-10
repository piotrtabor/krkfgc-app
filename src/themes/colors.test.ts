import { describe, expect, it } from 'vitest'

import { HexColor } from './colors'

describe('HexColor', () => {
  it('accepts 6-digit hex in either case', () => {
    expect(HexColor.safeParse('#1e75BB').success).toBe(true)
  })

  it.each(['red', '#fff', '#1e75bbff', '#1e75bb; background:url(x)', ' #1e75bb'])(
    'rejects %s, so a color can never carry CSS (0021)',
    (value) => {
      expect(HexColor.safeParse(value).success).toBe(false)
    },
  )
})
