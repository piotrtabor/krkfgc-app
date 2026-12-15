'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'

import type { Audience, DashboardSnapshot, Snapshot } from '@/rooms/snapshot'

import type { FeedMessage } from './broadcast'
import { reloadForNewBuild } from './build'
import { replaceEqualDeep } from './replaceEqualDeep'
import { type FeedStatus, watchFeed } from './watchdog'

export type { FeedStatus }

type SnapshotFor<A extends Audience> = A extends 'dashboard' ? DashboardSnapshot : Snapshot

/**
 * Room feed client: keeps the latest snapshot of a room from its SSE feed.
 * The watchdog keeps the feed open through drops, restarts and refusals. A
 * signed-out dashboard's feed stops and calls `onSignedOut`, until
 * `reconnectNow` after the member signs in again (issue 08, Decisions).
 * `reconnectNow` also skips any wait.
 *
 * `onSnapshot` runs for every snapshot message, like an event handler, with
 * the snapshot it replaces. An overlay whose page came from another build
 * than the server's reloads, to run the new code; a dashboard doesn't, as
 * that would lose an open draft.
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
  /** The dashboard feed found no session; it waits for `reconnectNow`. */
  onSignedOut?: () => void,
): {
  snapshot: SnapshotFor<A> | null
  status: FeedStatus
  serverOffset: number | null
  reconnectNow: () => void
} {
  const [snapshot, setSnapshot] = useState<SnapshotFor<A> | null>(initial)
  const [status, setStatus] = useState<FeedStatus>('connecting')
  const [serverOffset, setServerOffset] = useState<number | null>(null)
  // Set by the effect, read only in handlers.
  const feed = useRef<ReturnType<typeof watchFeed> | null>(null)

  const handleSnapshot = useEffectEvent((message: FeedMessage<SnapshotFor<A>>) => {
    if (audience === 'overlay') {
      // The build this page came from: Next provides it in the browser
      // (it removes `data-dpl-id` from <html> as soon as it reads it).
      const pageBuild = process.env.NEXT_DEPLOYMENT_ID || null
      if (reloadForNewBuild(pageBuild, message.build, sessionStorage)) {
        location.reload()
        return
      }
    }
    // Taken on arrival: the network delay is too small for a seconds countdown.
    setServerOffset(message.serverTime - Date.now())
    const next = replaceEqualDeep(snapshot, message.snapshot)
    onSnapshot?.(next, snapshot)
    setSnapshot(next)
  })

  const handleStatus = useEffectEvent((next: FeedStatus) => {
    setStatus(next)
    if (next === 'signed-out') onSignedOut?.()
  })

  useEffect(() => {
    const path = audience === 'overlay' ? `/r/${slug}/feed` : `/r/${slug}/dashboard/feed`
    const watched = watchFeed(path, {
      onSnapshot: (message) => handleSnapshot(message as FeedMessage<SnapshotFor<A>>),
      onNotFound: () => setSnapshot(null),
      onStatus: handleStatus,
    })
    feed.current = watched
    return () => {
      watched.close()
      feed.current = null
    }
  }, [slug, audience])

  return { snapshot, status, serverOffset, reconnectNow: () => feed.current?.reconnectNow() }
}
