'use client'

import { useActionState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DEFAULT_THEME_NAME } from '@/rooms/rules'

import { createRoomAction, type CreateRoomState } from './actions'
import { roomErrorMessages } from './messages'

/** `themes` are the theme names a room can start from (R4). */
export function CreateRoomForm({ themes }: { themes: string[] }) {
  const [state, action, pending] = useActionState<CreateRoomState, FormData>(createRoomAction, null)
  const defaultTheme = themes.includes(DEFAULT_THEME_NAME) ? DEFAULT_THEME_NAME : themes[0]

  return (
    <form action={action} className="grid gap-4">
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
      {themes.length > 0 && (
        <div className="grid gap-2">
          <Label htmlFor="room-theme">Starting theme</Label>
          {/* `name` gives the form a hidden input with the picked value. */}
          <Select name="themeName" defaultValue={defaultTheme}>
            <SelectTrigger id="room-theme" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {themes.map((theme) => (
                <SelectItem key={theme} value={theme}>
                  {theme}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {/* With no-theme, details carry the missing name, not a message. */}
          {state?.error === 'invalid' && state.details?.themeName && (
            <p className="text-sm text-destructive">{state.details.themeName}</p>
          )}
        </div>
      )}
      {state && roomErrorMessages[state.error] && (
        <p className="text-sm text-destructive">{roomErrorMessages[state.error]}</p>
      )}
      <Button type="submit" disabled={pending}>
        Create room
      </Button>
    </form>
  )
}
