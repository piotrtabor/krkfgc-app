'use client'

import { useEffect, useEffectEvent, useState } from 'react'

import type { Audience, DashboardSnapshot, Snapshot } from '@/rooms/snapshot'

import type { FeedMessage } from './broadcast'
import { replaceEqualDeep } from './replaceEqualDeep'

export type FeedStatus = 'connecting' | 'live' | 'not-found' | 'reconnecting' | 'closed'

type SnapshotFor<A extends Audience> = A extends 'dashboard' ? DashboardSnapshot : Snapshot

/**
 * Room feed client: keeps the latest snapshot of a room from its SSE feed.
 * EventSource reconnects on its own after a dropped connection. It stops
 * only on a non-200 answer, such as the dashboard feed's 401 for a
 * signed-out member: then the status is `closed`.
 *
 * `onSnapshot` runs for every snapshot message, like an event handler, with
 * the snapshot it replaces.
 *
 * Each new snapshot reuses the previous one's objects wherever they are
 * equal (0036), so memoized overlay sections skip unchanged slices.
 * `serverOffset` is how far the server's clock is ahead of this one, from
 * the latest message: the server's time is `Date.now() + serverOffset`.
 * Null until the first message.
 */
export function useRoomFeed<A extends Audience>(
  slug: string,
  audience: A,
  initial: SnapshotFor<A> | null = null,
  onSnapshot?: (next: SnapshotFor<A>, previous: SnapshotFor<A> | null) => void,
): { snapshot: SnapshotFor<A> | null; status: FeedStatus; serverOffset: number | null } {
  const [snapshot, setSnapshot] = useState<SnapshotFor<A> | null>(initial)
  const [status, setStatus] = useState<FeedStatus>('connecting')
  const [serverOffset, setServerOffset] = useState<number | null>(null)
  const handleSnapshot = useEffectEvent((message: FeedMessage<SnapshotFor<A>>) => {
    // Taken on arrival: the network delay is too small for a seconds countdown.
    setServerOffset(message.serverTime - Date.now())
    const next = replaceEqualDeep(snapshot, message.snapshot)
    onSnapshot?.(next, snapshot)
    setSnapshot(next)
    setStatus('live')
  })

  useEffect(() => {
    const path = audience === 'overlay' ? `/r/${slug}/feed` : `/r/${slug}/dashboard/feed`
    const source = new EventSource(path)

    source.addEventListener('snapshot', (event) => {
      type Message = FeedMessage<SnapshotFor<A>>
      handleSnapshot(JSON.parse((event as MessageEvent<string>).data) as Message)
    })
    source.addEventListener('not-found', () => {
      setSnapshot(null)
      setStatus('not-found')
    })
    source.onerror = () =>
      setStatus(source.readyState === EventSource.CLOSED ? 'closed' : 'reconnecting')

    return () => source.close()
  }, [slug, audience])

  return { snapshot, status, serverOffset }
}
