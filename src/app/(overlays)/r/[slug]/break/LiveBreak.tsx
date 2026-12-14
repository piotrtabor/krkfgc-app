'use client'

import { useNow } from '@/lib/useNow'
import { BreakOverlay } from '@/overlays/BreakOverlay'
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
  // The server's clock (0010): this PC's clock plus the offset from the
  // latest feed message. Until the browser's clock runs, the render time,
  // so the server HTML and the first browser render agree.
  const now = useNow(1000)
  const serverNow = now === null ? renderedAt : now + serverOffset
  // An unknown room draws nothing: the page stays transparent (0048).
  return <Canvas>{snapshot && <BreakOverlay snapshot={snapshot} serverNow={serverNow} />}</Canvas>
}
