import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { type FeedStatus, watchFeed } from './watchdog'

/** Stands in for the browser's EventSource: the test plays the server. */
class FakeEventSource {
  static readonly CONNECTING = 0
  static readonly OPEN = 1
  static readonly CLOSED = 2
  readyState = FakeEventSource.CONNECTING
  closed = false
  onerror: (() => void) | null = null
  private listeners = new Map<string, ((event: MessageEvent<string>) => void)[]>()

  constructor(readonly url: string) {}

  addEventListener(type: string, listener: (event: MessageEvent<string>) => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener])
  }

  close() {
    this.closed = true
    this.readyState = FakeEventSource.CLOSED
  }

  /** The server sends an event. */
  emit(type: string, data: unknown = {}) {
    this.readyState = FakeEventSource.OPEN
    const event = { data: JSON.stringify(data) } as MessageEvent<string>
    this.listeners.get(type)?.forEach((listener) => listener(event))
  }

  /** The connection fails; `CLOSED` means EventSource gave up for good. */
  fail(readyState: number) {
    this.readyState = readyState
    this.onerror?.()
  }
}

let sources: FakeEventSource[]
let statuses: FeedStatus[]
let snapshots: unknown[]
let notFound: number

const latest = () => sources.at(-1)!

function watch() {
  return watchFeed(
    '/r/stacja-1/feed',
    {
      onSnapshot: (message) => snapshots.push(message),
      onNotFound: () => notFound++,
      onStatus: (status) => statuses.push(status),
    },
    {
      createSource: (url) => {
        const source = new FakeEventSource(url)
        sources.push(source)
        return source as unknown as EventSource
      },
      // The random part of the reconnect delay: 0.5 × 2 s, so 6 s in all.
      random: () => 0.5,
    },
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  sources = []
  statuses = []
  snapshots = []
  notFound = 0
})

afterEach(() => {
  vi.useRealTimers()
})

describe('watchFeed', () => {
  it('passes snapshots on and goes live', () => {
    watch()
    latest().emit('snapshot', { snapshot: { slug: 'stacja-1' } })
    expect(snapshots).toEqual([{ snapshot: { slug: 'stacja-1' } }])
    expect(statuses.at(-1)).toBe('live')
  })

  it('reports a room that does not exist yet', () => {
    watch()
    latest().emit('not-found', { slug: 'stacja-1' })
    expect(notFound).toBe(1)
    expect(statuses.at(-1)).toBe('not-found')
  })

  it('recreates the feed after 37.5 s of silence, waiting 5–7 s first', () => {
    watch()
    latest().emit('snapshot')
    vi.advanceTimersByTime(37_499)
    expect(sources).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(sources[0].closed).toBe(true)
    expect(statuses.at(-1)).toBe('reconnecting')
    vi.advanceTimersByTime(5_999)
    expect(sources).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(sources).toHaveLength(2)
  })

  it('treats a ping as a sign of life', () => {
    watch()
    latest().emit('snapshot')
    vi.advanceTimersByTime(30_000)
    latest().emit('ping')
    vi.advanceTimersByTime(30_000)
    expect(sources[0].closed).toBe(false)
    vi.advanceTimersByTime(7_500)
    expect(sources[0].closed).toBe(true)
  })

  it('recreates the feed 5–7 s after EventSource gives up for good', () => {
    watch()
    latest().fail(FakeEventSource.CLOSED)
    expect(statuses.at(-1)).toBe('reconnecting')
    vi.advanceTimersByTime(6_000)
    expect(sources).toHaveLength(2)
    expect(sources[1].url).toBe('/r/stacja-1/feed')
  })

  it("leaves EventSource's own reconnect alone", () => {
    watch()
    latest().emit('snapshot')
    latest().fail(FakeEventSource.CONNECTING)
    expect(statuses.at(-1)).toBe('reconnecting')
    vi.advanceTimersByTime(10_000)
    expect(sources).toHaveLength(1)
  })

  it('stays busy while EventSource waits to retry a refused feed', () => {
    watch()
    latest().emit('busy')
    latest().fail(FakeEventSource.CONNECTING) // the server closed it
    expect(statuses.at(-1)).toBe('busy')
    latest().emit('snapshot')
    expect(statuses.at(-1)).toBe('live')
  })

  it('reconnects at once when asked, as after signing in', () => {
    const feed = watch()
    latest().fail(FakeEventSource.CLOSED)
    feed.reconnectNow()
    expect(sources).toHaveLength(2)
    vi.advanceTimersByTime(10_000)
    expect(sources).toHaveLength(2) // the pending retry was dropped
  })

  it('stops retrying when signed out, until asked to reconnect', () => {
    const feed = watch()
    latest().emit('signed-out')
    expect(statuses.at(-1)).toBe('signed-out')
    expect(sources[0].closed).toBe(true)
    vi.advanceTimersByTime(120_000)
    expect(sources).toHaveLength(1)
    feed.reconnectNow() // after signing in
    expect(sources).toHaveLength(2)
  })

  it('stops for good when closed', () => {
    const feed = watch()
    latest().emit('snapshot')
    feed.close()
    expect(sources[0].closed).toBe(true)
    vi.advanceTimersByTime(120_000)
    expect(sources).toHaveLength(1)
  })
})
