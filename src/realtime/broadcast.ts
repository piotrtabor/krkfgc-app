import type { PayloadRequest } from 'payload'

import { acquireFeed } from '@/limits'
import { HEARTBEAT_MS } from '@/realtime/heartbeat'
import {
  type Audience,
  type DashboardSnapshot,
  type Snapshot,
  loadSnapshot,
} from '@/rooms/snapshot'

/**
 * Room broadcast: the in-process registry of open feeds (0015).
 *
 * A feed is a Server-Sent Events response. It gets the full snapshot when it
 * opens and again after every change (0036).
 */

type Subscriber = {
  audience: Audience
  send: (chunk: string) => void
}

// Kept on globalThis so that Next.js dev reloads, and route handlers and
// server actions bundled separately, all share one registry.
const registryKey = Symbol.for('krkfgc.roomFeeds')
type Registry = Map<string, Set<Subscriber>>
const globalWithRegistry = globalThis as typeof globalThis & { [registryKey]?: Registry }
const registry: Registry = (globalWithRegistry[registryKey] ??= new Map())

// Every snapshot read-and-send for a room runs in this per-room queue, one
// after another. Without it a slow read could finish after a newer one and
// put stale data on stream. In order, the last message is always read after
// the last save.
const queuesKey = Symbol.for('krkfgc.roomFeedQueues')
type Queues = Map<string, Promise<void>>
const globalWithQueues = globalThis as typeof globalThis & { [queuesKey]?: Queues }
const queues: Queues = (globalWithQueues[queuesKey] ??= new Map())

function inRoomQueue(slug: string, task: () => Promise<void>): Promise<void> {
  const run = (queues.get(slug) ?? Promise.resolve()).then(task)
  const settled = run.catch(() => {}) // one failed task doesn't block the next
  queues.set(slug, settled)
  void settled.then(() => {
    if (queues.get(slug) === settled) queues.delete(slug)
  })
  return run
}

const encoder = new TextEncoder()

/** Formats one SSE message. `data` is a single line of JSON. */
export function sseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
}

/**
 * A feed's `snapshot` message. `serverTime` lets an overlay correct its
 * clock for the countdown (0010; issue 07, Decisions). `build` is the
 * server's deployment ID, null without one (`pnpm dev`): an overlay whose
 * page came from another build reloads (issue 08, Decisions).
 */
export type FeedMessage<S> = { snapshot: S; serverTime: number; build: string | null }

/**
 * A room's snapshot with the server's time: what a feed sends, and what an
 * overlay page renders first. The snapshot is null for an unknown slug.
 */
export async function loadFeedMessage(
  slug: string,
  audience: Audience,
  req?: PayloadRequest,
): Promise<FeedMessage<Snapshot | DashboardSnapshot | null>> {
  return {
    snapshot: await loadSnapshot(slug, audience, req),
    serverTime: Date.now(),
    // Set when the image is built; the same value Next stamps on each page.
    build: process.env.NEXT_DEPLOYMENT_ID || null,
  }
}

async function snapshotEvent(
  slug: string,
  audience: Audience,
  req?: PayloadRequest,
): Promise<string> {
  const message = await loadFeedMessage(slug, audience, req)
  // An unknown slug still gets a normal response, so EventSource keeps the
  // connection and picks the room up once it exists (0015, 0048).
  return message.snapshot ? sseEvent('snapshot', message) : sseEvent('not-found', { slug })
}

/** How long a refused feed waits before trying again (issue 08, Decisions). */
const BUSY_RETRY_MS = 30_000
/**
 * The browser's usual wait, sent at the start of every normal feed: a
 * `retry` sticks to its EventSource, so after one `busy` every later drop
 * would otherwise wait 30 s (issue 08, Decisions).
 */
const NORMAL_RETRY_MS = 3_000

const feedHeaders = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  'X-Accel-Buffering': 'no',
}

/** A feed that sends one event and ends, still a 200 (0015). */
function oneEventFeed(event: string, retryMs?: number): Response {
  const retry = retryMs === undefined ? '' : `retry: ${retryMs}\n`
  return new Response(retry + sseEvent(event, {}), { headers: feedHeaders })
}

/**
 * The dashboard feed's answer to a signed-out request. The client stops
 * retrying and asks the member to sign in (issue 08, Decisions).
 */
export const signedOutFeed = () => oneEventFeed('signed-out')

/**
 * Opens a feed. `ip` is the client's, for the per-IP limit. Over a limit,
 * the answer is still a 200, with a `busy` event that tells EventSource to
 * wait before reconnecting: a non-200 would stop it for good (0015, 0016).
 */
export function openRoomFeed({
  slug,
  audience,
  ip,
  signal,
  heartbeatMs = HEARTBEAT_MS,
}: {
  slug: string
  audience: Audience
  ip: string
  signal?: AbortSignal
  heartbeatMs?: number
}): Response {
  const release = acquireFeed({ slug, ip, audience })
  if (release === 'busy') return oneEventFeed('busy', BUSY_RETRY_MS)

  let subscriber: Subscriber | undefined
  let heartbeat: ReturnType<typeof setInterval> | undefined

  const remove = () => {
    clearInterval(heartbeat)
    release()
    if (!subscriber) return
    const set = registry.get(slug)
    set?.delete(subscriber)
    if (set?.size === 0) registry.delete(slug)
    subscriber = undefined
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      subscriber = {
        audience,
        send: (chunk) => {
          try {
            controller.enqueue(encoder.encode(chunk))
          } catch {
            remove() // the stream is already closed
          }
        },
      }
      subscriber.send(`retry: ${NORMAL_RETRY_MS}\n\n`)
      const set = registry.get(slug) ?? new Set()
      set.add(subscriber)
      registry.set(slug, set)
      signal?.addEventListener('abort', () => {
        remove()
        try {
          controller.close()
        } catch {
          // already closed
        }
      })

      await inRoomQueue(slug, async () => {
        const event = await snapshotEvent(slug, audience)
        subscriber?.send(event)
      })
      // After the first message, so a feed always starts with the room. A
      // named event, not an SSE comment: EventSource never passes comments
      // to JavaScript, so the watchdog couldn't see them (0015). A feed that
      // closed meanwhile gets no heartbeat.
      if (subscriber) {
        heartbeat = setInterval(() => subscriber?.send(sseEvent('ping', {})), heartbeatMs)
      }
    },
    cancel: remove,
  })

  return new Response(stream, { headers: feedHeaders })
}

/**
 * Sends a fresh snapshot to every feed open on these rooms. The snapshot is
 * built once per room and audience, not once per connection.
 *
 * A Payload hook passes its `req`: it runs before the save commits, and only
 * reads in the same transaction see the change (issue 09, Decisions).
 */
export async function notifyRoomsChanged(
  slugs: string[],
  { req }: { req?: PayloadRequest } = {},
): Promise<void> {
  await Promise.all(
    slugs.map((slug) =>
      inRoomQueue(slug, async () => {
        const subscribers = registry.get(slug)
        if (!subscribers?.size) return
        const byAudience = new Map<Audience, Promise<string>>()
        for (const subscriber of [...subscribers]) {
          let event = byAudience.get(subscriber.audience)
          if (!event) {
            event = snapshotEvent(slug, subscriber.audience, req)
            byAudience.set(subscriber.audience, event)
          }
          subscriber.send(await event)
        }
      }),
    ),
  )
}

/** For tests: how many feeds are open on a room. */
export function openFeedCount(slug: string): number {
  return registry.get(slug)?.size ?? 0
}
