import { describe, expect, it } from 'vitest'

import { loginPath, safeNext } from './next'

describe('safeNext (0046)', () => {
  it.each(['/rooms', '/r/stacja-1/dashboard', '/rooms?sort=new', '/r/a/dashboard#scores'])(
    'keeps the local path %s',
    (path) => {
      expect(safeNext(path)).toBe(path)
    },
  )

  it.each([
    ['another site', 'https://example.com'],
    ['a protocol-relative URL', '//example.com'],
    ['a backslash trick browsers read as //', '/\\example.com'],
    ['a script URL', 'javascript:alert(1)'],
    ['a relative path', 'rooms'],
    ['an empty string', ''],
    ['a missing value', undefined],
    ['a repeated parameter', ['/rooms', '/r/a/dashboard']],
    ['a tab hidden after the slash', '/\t/example.com'],
  ])('falls back to /rooms for %s', (_label, next) => {
    expect(safeNext(next)).toBe('/rooms')
  })
})

describe('loginPath', () => {
  it('sends the visitor to /login with the page to come back to', () => {
    // cspell:disable-next-line -- URL-encoded slashes glue words together
    expect(loginPath('/r/stacja-1/dashboard')).toBe('/login?next=%2Fr%2Fstacja-1%2Fdashboard')
  })
})
