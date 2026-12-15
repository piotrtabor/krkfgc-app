import { HEARTBEAT_MS } from './heartbeat'

export type FeedStatus =
  'connecting' | 'live' | 'not-found' | 'reconnecting' | 'busy' | 'signed-out'

export type FeedListeners = {
  /** A `snapshot` message, parsed. */
  onSnapshot: (message: unknown) => void
  onNotFound: () => void
  onStatus: (status: FeedStatus) => void
}

/** The wait before recreating a feed: 5 s, plus up to 2 s so that clients spread out. */
const RETRY_MS = 5_000
const RETRY_SPREAD_MS = 2_000
/** `EventSource.CLOSED`, fixed by the spec; the global doesn't exist in tests. */
const CLOSED = 2

/**
 * Room feed client's watchdog (0015): keeps one EventSource open on `url`
 * for as long as it isn't closed. EventSource reconnects on its own after a
 * dropped connection, but not after a non-200 answer (it closes for good),
 * and it never notices a connection that went silent. So the watchdog
 * recreates it after a closed source, and after 2.5 heartbeats without any
 * message, waiting 5–7 s first (issue 08, Decisions).
 *
 * No React here, so tests drive it with a fake EventSource and fake timers.
 */
export function watchFeed(
  url: string,
  listeners: FeedListeners,
  {
    createSource = (url: string) => new EventSource(url),
    heartbeatMs = HEARTBEAT_MS,
    random = Math.random,
  }: {
    createSource?: (url: string) => EventSource
    heartbeatMs?: number
    random?: () => number
  } = {},
) {
  let source: EventSource
  let status: FeedStatus = 'connecting'
  let silence: ReturnType<typeof setTimeout> | undefined
  let retry: ReturnType<typeof setTimeout> | undefined

  const setStatus = (next: FeedStatus) => {
    status = next
    listeners.onStatus(next)
  }

  const stop = () => {
    clearTimeout(silence)
    clearTimeout(retry)
    source.close()
  }

  const reconnectLater = () => {
    stop()
    setStatus('reconnecting')
    retry = setTimeout(connect, RETRY_MS + random() * RETRY_SPREAD_MS)
  }

  // Any message, a ping included, shows the connection is alive: the
  // silence timer starts over.
  const heardFromServer = () => {
    clearTimeout(silence)
    silence = setTimeout(reconnectLater, 2.5 * heartbeatMs)
  }

  function connect() {
    source = createSource(url)
    heardFromServer()
    source.addEventListener('snapshot', (event) => {
      heardFromServer()
      listeners.onSnapshot(JSON.parse((event as MessageEvent<string>).data))
      setStatus('live')
    })
    source.addEventListener('not-found', () => {
      heardFromServer()
      listeners.onNotFound()
      setStatus('not-found')
    })
    source.addEventListener('ping', heardFromServer)
    source.addEventListener('busy', () => {
      heardFromServer()
      setStatus('busy')
    })
    // Only the member can fix this: no retries until `reconnectNow`.
    source.addEventListener('signed-out', () => {
      stop()
      setStatus('signed-out')
    })
    source.onerror = () => {
      if (source.readyState === CLOSED) reconnectLater()
      // A refused feed is closed by the server and retried later by
      // EventSource itself; it stays `busy` until a message arrives.
      else if (status !== 'busy') setStatus('reconnecting')
    }
  }

  connect()
  return {
    close: stop,
    /** Drops any wait and connects again, as after signing in. */
    reconnectNow: () => {
      stop()
      connect()
    },
  }
}
