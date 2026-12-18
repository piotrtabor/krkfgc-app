import { afterEach, describe, expect, it, vi } from 'vitest'

import { healthResponse } from './check'

describe('healthResponse', () => {
  afterEach(() => vi.restoreAllMocks())

  it('answers 200 when the probe succeeds', async () => {
    const res = await healthResponse(async () => {}, 1000)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
  })

  it('answers 503 without the error when the probe fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await healthResponse(async () => {
      throw new Error('password authentication failed for user "krkfgc"')
    }, 1000)
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ ok: false })
  })

  it('answers 503 when the probe hangs past the timeout', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await healthResponse(() => new Promise(() => {}), 20)
    expect(res.status).toBe(503)
  })

  it('is never cached', async () => {
    const res = await healthResponse(async () => {}, 1000)
    expect(res.headers.get('cache-control')).toBe('no-store')
  })
})
