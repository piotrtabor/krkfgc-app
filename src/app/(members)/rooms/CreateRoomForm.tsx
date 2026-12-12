'use client'

import { useActionState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { createRoomAction, type CreateRoomState } from './actions'

const messages: Record<string, string> = {
  unauthenticated: 'Your session has ended. Reload the page to sign in again.',
  'no-theme': 'The default theme is missing. Run `pnpm seed`.',
  'no-game': 'No games exist yet. Run `pnpm seed`.',
}

export function CreateRoomForm() {
  const [state, action, pending] = useActionState<CreateRoomState, FormData>(createRoomAction, null)

  return (
    <form action={action} className="grid max-w-sm gap-4">
      <div className="grid gap-2">
        <Label htmlFor="room-name">Name</Label>
        <Input id="room-name" name="name" required maxLength={60} placeholder="Stacja 1" />
        {state?.details?.name && <p className="text-sm text-destructive">{state.details.name}</p>}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="room-slug">
          Slug (used in the overlay URLs, can&apos;t be changed later)
        </Label>
        <Input id="room-slug" name="slug" required maxLength={40} placeholder="stacja-1" />
        {state?.details?.slug && <p className="text-sm text-destructive">{state.details.slug}</p>}
      </div>
      {state && messages[state.error] && (
        <p className="text-sm text-destructive">{messages[state.error]}</p>
      )}
      <Button type="submit" disabled={pending}>
        Create room
      </Button>
    </form>
  )
}
