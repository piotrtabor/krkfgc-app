'use client'

import { Canvas } from '@/overlays/Canvas'
import { ScoreboardOverlay } from '@/overlays/ScoreboardOverlay'
import { useRoomFeed } from '@/realtime/client'
import type { Snapshot } from '@/rooms/snapshot'

export function LiveScoreboard({ slug, initial }: { slug: string; initial: Snapshot | null }) {
  const { snapshot } = useRoomFeed(slug, 'overlay', initial)
  // An unknown room draws nothing: the page stays transparent (0048).
  return <Canvas>{snapshot && <ScoreboardOverlay snapshot={snapshot} />}</Canvas>
}
