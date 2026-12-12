import { loadSnapshot } from '@/rooms/snapshot'

import { LiveScoreboard } from './LiveScoreboard'

export const dynamic = 'force-dynamic'

// The public scoreboard overlay (0002, 0037). Rendered with the current
// snapshot, then kept live by the feed.
export default async function ScoreboardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return <LiveScoreboard slug={slug} initial={await loadSnapshot(slug, 'overlay')} />
}
