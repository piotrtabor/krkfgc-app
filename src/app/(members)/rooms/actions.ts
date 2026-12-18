'use server'

import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'

import { actingMember } from '@/access/session'
import { type CommandResult, createRoom, deleteRoom, renameRoom } from '@/rooms/commands'

export type RoomFormState = Extract<CommandResult, { ok: false }> | { ok: true } | null
export type CreateRoomState = Extract<CommandResult, { ok: false }> | null

// One-line adapters over the commands (0038).
export async function createRoomAction(
  _previous: CreateRoomState,
  form: FormData,
): Promise<CreateRoomState> {
  const result = await createRoom(await actingMember(), {
    name: form.get('name'),
    slug: form.get('slug'),
    themeName: form.get('themeName') || undefined,
  })
  if (!result.ok) return result
  redirect(`/r/${result.slug}/dashboard`)
}

export async function renameRoomAction(
  _previous: RoomFormState,
  form: FormData,
): Promise<RoomFormState> {
  const result = await renameRoom(await actingMember(), {
    slug: form.get('slug'),
    name: form.get('name'),
  })
  if (result.ok) refresh()
  return result.ok ? { ok: true } : result
}

export async function deleteRoomAction(
  _previous: RoomFormState,
  form: FormData,
): Promise<RoomFormState> {
  const result = await deleteRoom(await actingMember(), { slug: form.get('slug') })
  if (result.ok) refresh()
  return result
}
