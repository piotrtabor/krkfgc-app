import Link from 'next/link'

import { memberOrLogin } from '@/access/session'
import { getPayloadClient } from '@/lib/payload'

import { SignOutButton } from '../login/SignOutButton'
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
    <main className="page">
      <SignOutButton displayName={member.displayName} />
      <h1>Rooms</h1>
      <ul>
        {rooms.map((room) => (
          <li key={room.id}>
            {room.name} (<code>{room.slug}</code>):{' '}
            <Link href={`/r/${room.slug}/dashboard`}>dashboard</Link>,{' '}
            <Link href={`/r/${room.slug}/scoreboard`}>scoreboard overlay</Link>
          </li>
        ))}
      </ul>
      <h2>New room</h2>
      <CreateRoomForm />
    </main>
  )
}
