'use client'

import { useActionState } from 'react'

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

const messages: Record<string, string> = {
  unauthenticated: 'Your session has ended. Reload the page to sign in again.',
  forbidden: 'Only the member who created this room, or an admin, can delete it.',
  'not-found': 'This room no longer exists.',
}

/** Deletes a room after a confirm (R6; issue 04, Decisions). */
export function DeleteRoomDialog({ slug, name }: { slug: string; name: string }) {
  const [state, action, pending] = useActionState<RoomFormState, FormData>(deleteRoomAction, null)
  const error = state && !state.ok ? messages[state.error] : null

  return (
    <AlertDialog>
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
            {/* Solid red: the last step before something that can't be undone. */}
            <Button
              type="submit"
              disabled={pending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete room
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
