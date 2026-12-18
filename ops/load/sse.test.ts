import { describe, expect, it } from 'vitest'

import { SseParser } from './sse'

describe('SseParser', () => {
  it('reads named events with JSON data', () => {
    const parser = new SseParser()
    expect(parser.push('event: snapshot\ndata: {"a":1}\n\nevent: ping\ndata: {}\n\n')).toEqual([
      { event: 'snapshot', data: { a: 1 } },
      { event: 'ping', data: {} },
    ])
  })

  it('keeps a message split across chunks until it ends', () => {
    const parser = new SseParser()
    expect(parser.push('event: snap')).toEqual([])
    expect(parser.push('shot\ndata: {"a"')).toEqual([])
    expect(parser.push(':2}\n\n')).toEqual([{ event: 'snapshot', data: { a: 2 } }])
  })

  it('skips a retry-only block', () => {
    const parser = new SseParser()
    expect(parser.push('retry: 3000\n\nevent: busy\ndata: {}\n\n')).toEqual([
      { event: 'busy', data: {} },
    ])
  })
})
