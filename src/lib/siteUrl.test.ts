import { describe, expect, it } from 'vitest'

import { serverUrl, siteUrl } from './siteUrl'

describe('siteUrl', () => {
  it('is https on SITE_HOSTNAME', () => {
    expect(siteUrl('/r/abc/scoreboard', { SITE_HOSTNAME: 'test.krkfgc.pl' })).toBe(
      'https://test.krkfgc.pl/r/abc/scoreboard',
    )
  })

  it('is the local dev server without SITE_HOSTNAME', () => {
    expect(siteUrl('/r/abc/scoreboard', {})).toBe('http://localhost:3000/r/abc/scoreboard')
  })
})

describe('serverUrl', () => {
  it("is Payload's server URL on SITE_HOSTNAME", () => {
    expect(serverUrl({ SITE_HOSTNAME: 'test.krkfgc.pl' })).toBe('https://test.krkfgc.pl')
  })

  it('is unset without SITE_HOSTNAME, so the dev server answers on any address', () => {
    expect(serverUrl({})).toBeUndefined()
  })
})
