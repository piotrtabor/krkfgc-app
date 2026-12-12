import { describe, expect, it } from 'vitest'

import { RoomSlug } from './rules'

describe('RoomSlug', () => {
  it.each(['stacja-1', 'abc', 'main-stage-2'])('accepts %s', (slug) => {
    expect(RoomSlug.safeParse(slug).success).toBe(true)
  })

  it.each([
    ['too short', 'ab'],
    ['uppercase', 'Stacja-1'],
    ['a space', 'stacja 1'],
    ['a leading hyphen', '-stacja'],
    ['a double hyphen', 'stacja--1'],
    ['a Polish letter', 'główna'],
    ['a slash', 'a/b'],
  ])('rejects %s', (_label, slug) => {
    expect(RoomSlug.safeParse(slug).success).toBe(false)
  })
})
