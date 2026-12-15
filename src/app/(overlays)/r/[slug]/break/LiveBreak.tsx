'use client'

import { useState } from 'react'

import { useNow } from '@/lib/useNow'
import { BreakOverlay, CLOCK_TICK_MS } from '@/overlays/BreakOverlay'
import { Canvas } from '@/overlays/Canvas'
import { useRoomFeed } from '@/realtime/client'
import type { Snapshot } from '@/rooms/snapshot'

export function LiveBreak({
  slug,
  initial,
  renderedAt,
}: {
  slug: string
  initial: Snapshot | null
  /** The server's time when the page was rendered. */
  renderedAt: number
}) {
  const { snapshot, serverOffset } = useRoomFeed(slug, 'overlay', initial)
  // Until the first feed message, the offset from the page's own render
  // time, taken when the page starts in the browser; the page took a moment
  // to arrive, so this runs a little behind, by far less than a minute.
  const [pageOffset] = useState(() => renderedAt - Date.now())
  // The server's clock (0010): this PC's clock plus the offset. Until the
  // browser's clock runs, the render time, so the server HTML and the first
  // browser render agree.
  const now = useNow(CLOCK_TICK_MS)
  const serverNow = now === null ? renderedAt : now + (serverOffset ?? pageOffset)
  // An unknown room draws nothing: the page stays transparent (0048).
  return <Canvas>{snapshot && <BreakOverlay snapshot={snapshot} serverNow={serverNow} />}</Canvas>
}
