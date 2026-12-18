import { memberOrLogin } from '@/access/session'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { getPayloadClient } from '@/lib/payload'
import { relationIdOrNull } from '@/lib/relationId'
import { siteUrl } from '@/lib/siteUrl'
import type { MarqueeImage } from '@/payload-types'
import { resolutionHeight, resolutionWidth, shortMarqueeImages } from '@/rooms/resolution'
import { canDeleteRoom } from '@/rooms/rules'

import { MembersShell } from '../MembersShell'
import { NewRoomDialog } from './NewRoomDialog'
import { RoomRow, type RoomRowData } from './RoomRow'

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
  const [{ docs: rooms }, { docs: themes }] = await Promise.all([
    payload.find({
      collection: 'rooms',
      // `like` ignores case and matches every word anywhere in the field.
      where: q ? { or: [{ name: { like: q } }, { slug: { like: q } }] } : undefined,
      sort: '-createdAt', // newest first: the room just set up is on top
      // Depth 1 for the creator's name and the marquee images' heights (R1, R3).
      depth: 1,
      select: {
        slug: true,
        name: true,
        createdBy: true,
        themeName: true,
        marquee: true,
        roomSettings: { resolution: true },
      },
      populate: { users: { displayName: true } },
      limit: 200,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'themes',
      sort: 'name',
      select: { name: true },
      pagination: false,
      overrideAccess: true,
    }),
  ])

  const rows: RoomRowData[] = rooms.map((room) => {
    const resolution = room.roomSettings.resolution
    const creator = typeof room.createdBy === 'object' ? room.createdBy : null
    return {
      slug: room.slug,
      name: room.name,
      creator: creator?.displayName ?? 'a removed member',
      themeName: room.themeName,
      obsSize: `${resolutionWidth(resolution)} × ${resolutionHeight(resolution)}`,
      urls: {
        scoreboard: siteUrl(`/r/${room.slug}/scoreboard`),
        break: siteUrl(`/r/${room.slug}/break`),
        dashboard: siteUrl(`/r/${room.slug}/dashboard`),
      },
      canDelete: canDeleteRoom(member, { createdBy: relationIdOrNull(room.createdBy) }),
      softMarquee:
        shortMarqueeImages(
          (room.marquee ?? []).filter((image): image is MarqueeImage => typeof image === 'object'),
          resolution,
        ).length > 0,
    }
  })

  return (
    <MembersShell title="Rooms" member={member}>
      <NewRoomDialog themes={themes.map((theme) => theme.name)} />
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
          {rows.map((room) => (
            <RoomRow key={room.slug} room={room} />
          ))}
        </TableBody>
      </Table>
    </MembersShell>
  )
}
