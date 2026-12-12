import Link from 'next/link'

import { memberOrLogin } from '@/access/session'
import { getPayloadClient } from '@/lib/payload'

import { MembersShell } from '../MembersShell'
import { CreateRoomForm } from './CreateRoomForm'

export const dynamic = 'force-dynamic'

export default async function RoomsPage() {
  const member = await memberOrLogin('/rooms')
  const payload = await getPayloadClient()
  const { docs: rooms } = await payload.find({
    collection: 'rooms',
    sort: '-createdAt', // newest first: the room just set up is on top
    depth: 0,
    limit: 200,
    overrideAccess: true,
  })

  return (
    <MembersShell title="Rooms" member={member}>
      <ul className="divide-y">
        {rooms.map((room) => (
          <li key={room.id} className="flex flex-wrap items-baseline gap-x-3 py-2">
            <span className="font-medium">{room.name}</span>
            <code className="text-muted-foreground">{room.slug}</code>
            <span className="flex gap-3">
              <Link className="underline" href={`/r/${room.slug}/dashboard`}>
                dashboard
              </Link>
              <Link className="underline" href={`/r/${room.slug}/scoreboard`}>
                scoreboard overlay
              </Link>
            </span>
          </li>
        ))}
      </ul>
      <section className="grid gap-4">
        <h2 className="text-lg font-semibold">New room</h2>
        <CreateRoomForm />
      </section>
    </MembersShell>
  )
}
