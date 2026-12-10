import Link from 'next/link'
import { notFound } from 'next/navigation'

import { loadSnapshot } from '@/rooms/snapshot'

import { ScoreboardForm } from './ScoreboardForm'

export const dynamic = 'force-dynamic'

// A plain dashboard for slice 01. The full scoreboard tab, with drafts and
// the dashboard feed, is issue 05.
export default async function DashboardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const snapshot = await loadSnapshot(slug, 'dashboard')
  if (!snapshot) notFound()

  const { p1Name, p2Name, p1Score, p2Score } = snapshot.scoreboard
  return (
    <main className="page">
      <p>
        <Link href="/rooms">← Rooms</Link>
      </p>
      <h1>Dashboard: {slug}</h1>
      <p>
        Scoreboard overlay: <Link href={`/r/${slug}/scoreboard`}>/r/{slug}/scoreboard</Link>
      </p>
      <ScoreboardForm slug={slug} initial={{ p1Name, p2Name, p1Score, p2Score }} />
    </main>
  )
}
