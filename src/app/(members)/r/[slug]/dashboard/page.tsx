import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { memberOrLogin } from '@/access/session'
import { CopyButton } from '@/components/CopyButton'
import { siteUrl } from '@/lib/siteUrl'
import { loadSnapshot } from '@/rooms/snapshot'

import { MembersShell } from '../../../MembersShell'
import { ScoreboardForm } from './ScoreboardForm'

export const dynamic = 'force-dynamic'

export default async function DashboardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const member = await memberOrLogin(`/r/${slug}/dashboard`)
  const snapshot = await loadSnapshot(slug, 'dashboard')
  if (!snapshot) notFound()

  const { p1Name, p2Name, p1Score, p2Score } = snapshot.scoreboard
  const overlayUrl = siteUrl(`/r/${slug}/scoreboard`)
  return (
    <MembersShell title={`Dashboard: ${slug}`} member={member}>
      <Link href="/rooms" className="flex items-center gap-1 text-sm underline">
        <ChevronLeft className="size-4" /> Rooms
      </Link>
      <p className="text-sm">
        Scoreboard overlay:{' '}
        <CopyButton value={overlayUrl} label="Copy scoreboard URL">
          <code>{overlayUrl}</code>
        </CopyButton>
      </p>
      <ScoreboardForm slug={slug} initial={{ p1Name, p2Name, p1Score, p2Score }} />
    </MembersShell>
  )
}
