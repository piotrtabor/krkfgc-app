'use client'

import { useActionState, useState } from 'react'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

import { deleteRoomAction, type RoomFormState } from './actions'
import { roomErrorMessages } from './messages'

/** Deletes a room after a confirm (R6; issue 04, Decisions). */
export function DeleteRoomDialog({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState<RoomFormState, FormData>(
    async (previous, form) => {
      const result = await deleteRoomAction(previous, form)
      if (result?.ok) setOpen(false)
      return result
    },
    null,
  )
  const error = state && !state.ok ? roomErrorMessages[state.error] : null

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="destructive" size="sm" />}>
        Delete
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            Overlays using {slug} go blank. This can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <form action={action}>
          <input type="hidden" name="slug" value={slug} />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button type="submit" variant="destructiveSolid" disabled={pending}>
              Delete room
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
