import { Palette, ScanEye, Settings } from 'lucide-react'
import Link from 'next/link'

import { memberOrLogin } from '@/access/session'
import { CopyButton } from '@/components/CopyButton'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getPayloadClient } from '@/lib/payload'
import { siteUrl } from '@/lib/siteUrl'
import type { MarqueeImage } from '@/payload-types'
import { shortMarqueeImages } from '@/rooms/resolution'

import { MembersShell } from '../MembersShell'
import { NewRoomDialog } from './NewRoomDialog'

export const dynamic = 'force-dynamic'

export default async function RoomsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>
}) {
  const member = await memberOrLogin('/rooms')
  const { q: raw } = await searchParams
  const q = (typeof raw === 'string' ? raw : '').trim().slice(0, 100)
  const payload = await getPayloadClient()
  const { docs: rooms } = await payload.find({
    collection: 'rooms',
    // `like` ignores case and matches every word anywhere in the field.
    where: q ? { or: [{ name: { like: q } }, { slug: { like: q } }] } : undefined,
    sort: '-createdAt', // newest first: the room just set up is on top
    // Depth 1 for the marquee images' heights, for the badge (R3).
    depth: 1,
    select: { slug: true, name: true, marquee: true, roomSettings: { resolution: true } },
    limit: 200,
    overrideAccess: true,
  })

  return (
    <MembersShell title="Rooms" member={member}>
      <NewRoomDialog />
      {/* A plain GET form: the search lives in the URL and needs no JavaScript. */}
      <form method="get" action="/rooms" role="search">
        <Input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search by name or slug"
          aria-label="Search rooms"
        />
      </form>
      {q && rooms.length === 0 && <p className="text-muted-foreground">No rooms match “{q}”.</p>}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead className="hidden sm:table-cell">Slug</TableHead>
            <TableHead className="text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rooms.map((room) => (
            <TableRow key={room.id}>
              {/* On a phone the slug moves under the name, so the actions stay in view. */}
              <TableCell className="whitespace-normal">
                <div className="font-medium">
                  {room.name}
                  {shortMarqueeImages(
                    (room.marquee ?? []).filter(
                      (image): image is MarqueeImage => typeof image === 'object',
                    ),
                    room.roomSettings.resolution,
                  ).length > 0 && (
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
                  <CopyButton
                    value={siteUrl(`/r/${room.slug}/scoreboard`)}
                    label="Copy scoreboard URL"
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </MembersShell>
  )
}
