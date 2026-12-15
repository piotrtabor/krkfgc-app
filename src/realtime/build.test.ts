import { beforeEach, describe, expect, it } from 'vitest'

import { reloadForNewBuild } from './build'

/** sessionStorage's two methods that matter, in memory. */
class MemoryStorage {
  private items = new Map<string, string>()
  getItem(key: string) {
    return this.items.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.items.set(key, value)
  }
}

let storage: MemoryStorage

beforeEach(() => {
  storage = new MemoryStorage()
})

describe('reloadForNewBuild', () => {
  it('reloads once when the server runs another build than the page', () => {
    expect(reloadForNewBuild('sha-old', 'sha-new', storage)).toBe(true)
    // After the reload, a page that still came from the old build must not loop.
    expect(reloadForNewBuild('sha-old', 'sha-new', storage)).toBe(false)
  })

  it('reloads again for the next deploy', () => {
    reloadForNewBuild('sha-1', 'sha-2', storage)
    expect(reloadForNewBuild('sha-2', 'sha-3', storage)).toBe(true)
  })

  it('stays put on the same build', () => {
    expect(reloadForNewBuild('sha-1', 'sha-1', storage)).toBe(false)
  })

  it('does nothing when either side has no build ID, as in pnpm dev', () => {
    expect(reloadForNewBuild(null, 'sha-1', storage)).toBe(false)
    expect(reloadForNewBuild('sha-1', null, storage)).toBe(false)
  })
})
