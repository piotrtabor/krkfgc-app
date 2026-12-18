import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { memberOrLogin } from '@/access/session'
import { assetUrl } from '@/collections/library/assetUrl'
import { getPayloadClient } from '@/lib/payload'
import { customizationFromRoom } from '@/rooms/customization'

import { MembersShell } from '../../../MembersShell'
import { CustomizeForm, type LibraryImage } from './CustomizeForm'

export const dynamic = 'force-dynamic'

/** Everything in one library collection, for the page's pickers. */
async function library(collection: 'logos' | 'marquee-images' | 'box-images') {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection,
    sort: 'name',
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  return docs
    .filter((doc) => doc.url)
    .map((doc): LibraryImage => ({
      id: doc.id,
      name: doc.name,
      url: assetUrl({ url: doc.url!, updatedAt: doc.updatedAt }),
      width: doc.width ?? 0,
      height: doc.height ?? 0,
    }))
}

export default async function CustomizePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const member = await memberOrLogin(`/rooms/${slug}/customize`)
  const payload = await getPayloadClient()
  const room = (
    await payload.find({
      collection: 'rooms',
      where: { slug: { equals: slug } },
      depth: 1,
      limit: 1,
      overrideAccess: true,
    })
  ).docs[0]
  if (!room) notFound()

  const [themes, games, logos, marqueeImages, boxImages] = await Promise.all([
    payload
      .find({
        collection: 'themes',
        sort: 'name',
        select: { name: true },
        pagination: false,
        overrideAccess: true,
      })
      .then(({ docs }) => docs.map((theme) => theme.name)),
    payload
      .find({
        collection: 'games',
        sort: 'name',
        pagination: false,
        depth: 0,
        overrideAccess: true,
      })
      .then(({ docs }) => docs.map(({ id, name }) => ({ id, name }))),
    library('logos'),
    library('marquee-images'),
    library('box-images'),
  ])
  const savedBy = room.customizationSavedBy
  const lastSave = room.customizationSavedAt
    ? {
        by: typeof savedBy === 'object' && savedBy ? savedBy.displayName : 'a removed member',
        at: room.customizationSavedAt,
      }
    : null

  return (
    <MembersShell title={`Customize: ${room.name}`} member={member}>
      <div className="flex flex-wrap gap-4 text-sm">
        <Link href="/rooms" className="flex items-center gap-1 underline">
          <ChevronLeft className="size-4" /> Rooms
        </Link>
        <Link href={`/r/${slug}/dashboard`} className="underline">
          Dashboard
        </Link>
      </div>
      <CustomizeForm
        slug={slug}
        initial={customizationFromRoom(room)}
        lastSave={lastSave}
        themes={themes}
        library={{ games, logos, marqueeImages, boxImages }}
      />
    </MembersShell>
  )
}
