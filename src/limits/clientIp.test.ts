import { describe, expect, it } from 'vitest'

import { clientIp } from './clientIp'

const withForwarded = (value: string) => new Headers({ 'x-forwarded-for': value })

describe('clientIp', () => {
  it('reads the address Caddy adds', () => {
    expect(clientIp(withForwarded('203.0.113.7'))).toBe('203.0.113.7')
  })

  it('takes the last entry, because a client can fake the earlier ones', () => {
    expect(clientIp(withForwarded('1.2.3.4, 203.0.113.7'))).toBe('203.0.113.7')
  })

  it('is "unknown" without the header, as in local development', () => {
    expect(clientIp(new Headers())).toBe('unknown')
  })

  it('is "unknown" when the last entry is empty', () => {
    expect(clientIp(withForwarded('1.2.3.4, '))).toBe('unknown')
  })
})
