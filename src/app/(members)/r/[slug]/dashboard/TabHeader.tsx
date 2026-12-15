'use client'

import { Badge } from '@/components/ui/badge'
import { formatTimeAgo } from '@/dashboard/timeAgo'
import type { TabDraft } from '@/dashboard/useDashboard'
import { useNow } from '@/lib/useNow'
import type { FeedStatus } from '@/realtime/client'

export function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-sm text-destructive">{message}</p> : null
}

const feedNotices: Partial<Record<FeedStatus, string>> = {
  reconnecting: 'Reconnecting to live updates…',
  busy: 'This room has too many open connections. Trying again in 30 s.',
  'signed-out': 'Signed out, so live updates stopped. Save to sign in again; your changes stay.',
}

/** Who saved the tab last, DRAFT!, and a feed that isn't live. */
export function TabHeader({ tab, status }: { tab: TabDraft<unknown>; status: FeedStatus }) {
  const now = useNow()
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <p
        data-testid="last-saved"
        data-new={tab.lastSaveIsNew}
        className={
          tab.lastSaveIsNew
            ? 'rounded bg-amber-200 px-1 text-amber-950 dark:bg-amber-500/30 dark:text-amber-100'
            : 'text-muted-foreground'
        }
      >
        {tab.lastSave
          ? `Last saved by ${tab.lastSave.by}${now === null ? '' : ` · ${formatTimeAgo(tab.lastSave.at, now)}`}`
          : 'Not saved yet'}
      </p>
      {tab.isDraft && <Badge variant="destructive">DRAFT!</Badge>}
      {feedNotices[status] && <p className="text-destructive">{feedNotices[status]}</p>}
    </div>
  )
}
