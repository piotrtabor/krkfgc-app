'use client'

import { useActionState, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { renameRoomAction, type RoomFormState } from './actions'

const messages: Record<string, string> = {
  unauthenticated: 'Your session has ended. Reload the page to sign in again.',
  'not-found': 'This room no longer exists.',
}

/** Renames a room; the slug stays (R5). */
export function RenameRoomDialog({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState<RoomFormState, FormData>(
    async (previous, form) => {
      const result = await renameRoomAction(previous, form)
      if (result?.ok) setOpen(false)
      return result
    },
    null,
  )
  const error = state && !state.ok ? state : null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Rename</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename room</DialogTitle>
        </DialogHeader>
        <form action={action} className="grid gap-4">
          <input type="hidden" name="slug" value={slug} />
          <div className="grid gap-2">
            <Label htmlFor={`rename-${slug}`}>Name</Label>
            <Input id={`rename-${slug}`} name="name" required maxLength={60} defaultValue={name} />
            {error?.details?.name && (
              <p className="text-sm text-destructive">{error.details.name}</p>
            )}
          </div>
          {error && messages[error.error] && (
            <p className="text-sm text-destructive">{messages[error.error]}</p>
          )}
          <Button type="submit" disabled={pending}>
            Save name
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
