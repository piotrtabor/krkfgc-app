import { describe, expect, it } from 'vitest'

import { overlayFeedsPerIp } from './feeds'

describe('overlayFeedsPerIp', () => {
  it('is 20 without the setting (0016)', () => {
    expect(overlayFeedsPerIp({})).toEqual({ limit: 20, overridden: false })
  })

  it('takes OVERLAY_FEEDS_PER_IP, for a load test (issue 14)', () => {
    expect(overlayFeedsPerIp({ OVERLAY_FEEDS_PER_IP: '400' })).toEqual({
      limit: 400,
      overridden: true,
    })
  })

  it.each(['', '0', '-5', '2.5', 'lots'])('keeps 20 for %j', (value) => {
    expect(overlayFeedsPerIp({ OVERLAY_FEEDS_PER_IP: value })).toEqual({
      limit: 20,
      overridden: false,
    })
  })
})
