'use server'

import { redirect } from 'next/navigation'

import { devMember } from '@/access/actor'
import { type CommandResult, createRoom } from '@/rooms/commands'

export type CreateRoomState = Extract<CommandResult, { ok: false }> | null

// A one-line adapter over the command (0038); the actor becomes the
// signed-in member in issue 02.
export async function createRoomAction(
  _previous: CreateRoomState,
  form: FormData,
): Promise<CreateRoomState> {
  const result = await createRoom(devMember(), {
    name: form.get('name'),
    slug: form.get('slug'),
  })
  if (!result.ok) return result
  redirect(`/r/${result.slug}/dashboard`)
}
