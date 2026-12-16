import { describe, expect, it } from 'vitest'

import { assetUrl } from './assetUrl'

describe('assetUrl (L4, 0007)', () => {
  it("adds the item's updatedAt, in milliseconds, as the version", () => {
    expect(
      assetUrl({ url: '/api/logos/file/bijatyki.png', updatedAt: '2026-12-16T10:00:00.000Z' }),
    ).toBe('/api/logos/file/bijatyki.png?v=1797415200000')
  })

  it('gives a new URL when the item is saved again', () => {
    const url = '/api/logos/file/bijatyki.png'
    expect(assetUrl({ url, updatedAt: '2026-12-16T10:00:00.000Z' })).not.toBe(
      assetUrl({ url, updatedAt: '2026-12-16T10:00:01.000Z' }),
    )
  })
})
