import { type Audience, loadSnapshot } from '@/rooms/snapshot'

/**
 * Room broadcast: the in-process registry of open feeds (0015).
 *
 * A feed is a Server-Sent Events response. It gets the full snapshot when it
 * opens and again after every change (0036). Heartbeats, the watchdog,
 * connection caps and `busy` arrive in issue 08.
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

const encoder = new TextEncoder()

/** Formats one SSE message. `data` is a single line of JSON. */
export function sseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
}

async function snapshotEvent(slug: string, audience: Audience): Promise<string> {
  const snapshot = await loadSnapshot(slug, audience)
  // An unknown slug still gets a normal response, so EventSource keeps the
  // connection and picks the room up once it exists (0015, 0048).
  return snapshot ? sseEvent('snapshot', snapshot) : sseEvent('not-found', { slug })
}

export function openRoomFeed({
  slug,
  audience,
  signal,
}: {
  slug: string
  audience: Audience
  signal?: AbortSignal
}): Response {
  let subscriber: Subscriber | undefined

  const remove = () => {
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

      subscriber.send(await snapshotEvent(slug, audience))
    },
    cancel: remove,
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}

/**
 * Sends a fresh snapshot to every feed open on these rooms. The snapshot is
 * built once per room and audience, not once per connection.
 */
export async function notifyRoomsChanged(slugs: string[]): Promise<void> {
  await Promise.all(
    slugs.map(async (slug) => {
      const subscribers = registry.get(slug)
      if (!subscribers?.size) return
      const byAudience = new Map<Audience, Promise<string>>()
      for (const subscriber of [...subscribers]) {
        let event = byAudience.get(subscriber.audience)
        if (!event) {
          event = snapshotEvent(slug, subscriber.audience)
          byAudience.set(subscriber.audience, event)
        }
        subscriber.send(await event)
      }
    }),
  )
}

/** For tests: how many feeds are open on a room. */
export function openFeedCount(slug: string): number {
  return registry.get(slug)?.size ?? 0
}
