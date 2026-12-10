import Link from 'next/link'

import { getPayloadClient } from '@/lib/payload'

import { CreateRoomForm } from './CreateRoomForm'

export const dynamic = 'force-dynamic'

// A bare rooms page for slice 01; the real one is issue 04.
export default async function RoomsPage() {
  const payload = await getPayloadClient()
  const { docs: rooms } = await payload.find({
    collection: 'rooms',
    sort: 'name',
    depth: 0,
    limit: 200,
    overrideAccess: true,
  })

  return (
    <main className="page">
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
