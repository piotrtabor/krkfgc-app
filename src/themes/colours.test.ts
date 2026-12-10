import { describe, expect, it } from 'vitest'

import { HexColour } from './colours'

describe('HexColour', () => {
  it('accepts 6-digit hex in either case', () => {
    expect(HexColour.safeParse('#1e75BB').success).toBe(true)
  })

  it.each(['red', '#fff', '#1e75bbff', '#1e75bb; background:url(x)', ' #1e75bb'])(
    'rejects %s, so a colour can never carry CSS (0021)',
    (value) => {
      expect(HexColour.safeParse(value).success).toBe(false)
    },
  )
})
