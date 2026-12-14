import { loadFeedMessage } from '@/realtime/broadcast'

import { LiveBreak } from './LiveBreak'

export const dynamic = 'force-dynamic'

// The public break overlay (0002, O3). Rendered with the current snapshot
// and the server's time, then kept live by the feed.
export default async function BreakPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { snapshot, serverTime } = await loadFeedMessage(slug, 'overlay')
  return <LiveBreak slug={slug} initial={snapshot} renderedAt={serverTime} />
}
