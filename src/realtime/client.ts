'use client'

import { useEffect, useState } from 'react'

import type { Audience, Snapshot } from '@/rooms/snapshot'

export type FeedStatus = 'connecting' | 'live' | 'not-found' | 'reconnecting'

/**
 * Room feed client: keeps the latest snapshot of a room from its SSE feed.
 * EventSource reconnects on its own after a dropped connection. The watchdog,
 * clock offset and structural sharing arrive in issues 07 and 08.
 */
export function useRoomFeed(
  slug: string,
  audience: Audience,
  initial: Snapshot | null = null,
): { snapshot: Snapshot | null; status: FeedStatus } {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(initial)
  const [status, setStatus] = useState<FeedStatus>('connecting')

  useEffect(() => {
    const path = audience === 'overlay' ? `/r/${slug}/feed` : `/r/${slug}/dashboard/feed`
    const source = new EventSource(path)

    source.addEventListener('snapshot', (event) => {
      setSnapshot(JSON.parse((event as MessageEvent<string>).data) as Snapshot)
      setStatus('live')
    })
    source.addEventListener('not-found', () => {
      setSnapshot(null)
      setStatus('not-found')
    })
    source.onerror = () => setStatus('reconnecting')

    return () => source.close()
  }, [slug, audience])

  return { snapshot, status }
}
