import { afterEach, describe, expect, it, vi } from 'vitest'

import { GET } from '@/app/route'

describe('GET /', () => {
  afterEach(() => vi.unstubAllEnvs())

  it.each(['test.krkfgc.pl', undefined])('sends %s to /rooms (P9)', (hostname) => {
    vi.stubEnv('SITE_HOSTNAME', hostname)
    const res = GET()
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('/rooms')
  })

  it('is a 404 on krkfgc.pl', () => {
    vi.stubEnv('SITE_HOSTNAME', 'krkfgc.pl')
    expect(GET().status).toBe(404)
  })
})
