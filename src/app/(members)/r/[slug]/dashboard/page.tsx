import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { memberOrLogin } from '@/access/session'
import { CopyButton } from '@/components/CopyButton'
import { siteUrl } from '@/lib/siteUrl'
import { loadSnapshot } from '@/rooms/snapshot'

import { MembersShell } from '../../../MembersShell'
import { Dashboard } from './Dashboard'

export const dynamic = 'force-dynamic'

export default async function DashboardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const member = await memberOrLogin(`/r/${slug}/dashboard`)
  const snapshot = await loadSnapshot(slug, 'dashboard')
  if (!snapshot) notFound()

  const overlays = [
    { name: 'Scoreboard', url: siteUrl(`/r/${slug}/scoreboard`) },
    { name: 'Break', url: siteUrl(`/r/${slug}/break`) },
  ]
  return (
    <MembersShell
      title={`Dashboard: ${slug}`}
      member={member}
      // Room for the desktop preview at half size (issue 06, Decisions).
      className="lg:max-w-5xl"
    >
      <div className="flex flex-wrap gap-4 text-sm">
        <Link href="/rooms" className="flex items-center gap-1 underline">
          <ChevronLeft className="size-4" /> Rooms
        </Link>
        <Link href={`/rooms/${slug}/customize`} className="underline">
          Customize
        </Link>
      </div>
      {overlays.map(({ name, url }) => (
        <p key={name} className="text-sm">
          {name} overlay:{' '}
          <CopyButton value={url} label={`Copy ${name.toLowerCase()} URL`}>
            <code>{url}</code>
          </CopyButton>
        </p>
      ))}
      <Dashboard slug={slug} initial={snapshot} />
    </MembersShell>
  )
}
