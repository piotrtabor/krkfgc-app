'use client'

import { ChevronDown, Palette, ScanEye, Settings } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { CopyButton } from '@/components/CopyButton'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { TableCell, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'

import { DeleteRoomDialog } from './DeleteRoomDialog'
import { RenameRoomDialog } from './RenameRoomDialog'

/** One room on /rooms, as the page prepares it on the server. */
export type RoomRowData = {
  slug: string
  name: string
  creator: string
  themeName: string
  /** The OBS browser source size, e.g. "1920 × 1080" (0018). */
  obsSize: string
  urls: { scoreboard: string; break: string; dashboard: string }
  canDelete: boolean
  softMarquee: boolean
}

/**
 * A room's row, and under it, once expanded, its details: what a member
 * needs to set up a station, and the rare actions (issue 04, Decisions).
 */
export function RoomRow({ room }: { room: RoomRowData }) {
  const [open, setOpen] = useState(false)
  const panelId = `details-${room.slug}`

  return (
    <>
      <TableRow>
        {/* On a phone the slug moves under the name, so the actions stay in view. */}
        <TableCell className="whitespace-normal">
          <div className="font-medium">
            {room.name}
            {room.softMarquee && (
              <Badge
                variant="outline"
                className="ml-2 border-amber-500 text-amber-700 dark:text-amber-400"
                title="A marquee image is shorter than this room's resolution, so it looks soft on stream. Customize the room to replace it."
                data-testid="marquee-badge"
              >
                Soft marquee
              </Badge>
            )}
          </div>
          <CopyButton
            value={room.slug}
            label={`Copy slug ${room.slug}`}
            className="text-xs text-muted-foreground sm:hidden"
          >
            <code>{room.slug}</code>
          </CopyButton>
        </TableCell>
        <TableCell className="hidden text-muted-foreground sm:table-cell">
          <CopyButton value={room.slug} label={`Copy slug ${room.slug}`}>
            <code>{room.slug}</code>
          </CopyButton>
        </TableCell>
        <TableCell>
          <div className="flex justify-end gap-2">
            <Link
              href={`/r/${room.slug}/dashboard`}
              className={buttonVariants({ size: 'icon' })}
              aria-label="Dashboard"
              title="Dashboard"
            >
              <Settings />
            </Link>
            <Link
              href={`/rooms/${room.slug}/customize`}
              className={buttonVariants({ variant: 'outline', size: 'icon' })}
              aria-label="Customize"
              title="Customize"
            >
              <Palette />
            </Link>
            <Link
              href={`/r/${room.slug}/scoreboard`}
              className={buttonVariants({ variant: 'outline', size: 'icon' })}
              aria-label="Preview overlay"
              title="Preview overlay"
            >
              <ScanEye />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Details"
              title="Details"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpen((was) => !was)}
            >
              <ChevronDown className={cn('transition-transform', open && 'rotate-180')} />
            </Button>
          </div>
        </TableCell>
      </TableRow>
      {open && (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={3} className="whitespace-normal">
            <section
              id={panelId}
              aria-label={`Details of ${room.name}`}
              className="grid gap-4 py-2"
            >
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="text-muted-foreground">Created by</dt>
                <dd>{room.creator}</dd>
                <dt className="text-muted-foreground">Theme</dt>
                <dd>{room.themeName}</dd>
                <dt className="text-muted-foreground">OBS browser source</dt>
                <dd>{room.obsSize}</dd>
              </dl>
              <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 text-sm">
                <Address label="Scoreboard" what="scoreboard" url={room.urls.scoreboard} />
                <Address label="Break" what="break" url={room.urls.break} />
                <Address label="Dashboard" what="dashboard" url={room.urls.dashboard} />
              </dl>
              <div className="flex gap-2">
                <RenameRoomDialog slug={room.slug} name={room.name} />
                {room.canDelete && <DeleteRoomDialog slug={room.slug} name={room.name} />}
              </div>
            </section>
          </TableCell>
        </TableRow>
      )}
    </>
  )
}

function Address({ label, what, url }: { label: string; what: string; url: string }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0">
        <CopyButton value={url} label={`Copy ${what} URL`} className="max-w-full">
          <code className="truncate">{url}</code>
        </CopyButton>
      </dd>
    </>
  )
}
