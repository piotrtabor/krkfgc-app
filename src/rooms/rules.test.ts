import { describe, expect, it } from 'vitest'

import { canDeleteRoom, RoomSlug } from './rules'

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

describe('canDeleteRoom (0005)', () => {
  const creator = { userId: 1, displayName: 'Ania', isAdmin: false }
  const other = { userId: 2, displayName: 'Bartek', isAdmin: false }
  const admin = { userId: 3, displayName: 'Ola', isAdmin: true }

  it('lets the creator and an admin delete', () => {
    expect(canDeleteRoom(creator, { createdBy: 1 })).toBe(true)
    expect(canDeleteRoom(admin, { createdBy: 1 })).toBe(true)
  })

  it('refuses any other member', () => {
    expect(canDeleteRoom(other, { createdBy: 1 })).toBe(false)
  })

  it('leaves a room whose creator was removed to admins', () => {
    expect(canDeleteRoom(other, { createdBy: null })).toBe(false)
    expect(canDeleteRoom(admin, { createdBy: null })).toBe(true)
  })
})
