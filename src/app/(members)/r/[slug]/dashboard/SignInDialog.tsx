'use client'

import { useActionState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { signInAgainAction, type SignInAgainState } from '../../../login/actions'
import { signInMessages } from '../../../login/messages'

/**
 * Opens when a save or the feed finds the session expired (0030). Signing in
 * keeps the page and its drafts; the member then saves again (issue 08,
 * Decisions).
 */
export function SignInDialog({
  open,
  onOpenChange,
  onSignedIn,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSignedIn: () => void
}) {
  const [state, action, pending] = useActionState<SignInAgainState, FormData>(
    async (previous, form) => {
      const result = await signInAgainAction(previous, form)
      // Told here, from the action, rather than from an effect on `state`.
      if (result?.ok) onSignedIn()
      return result
    },
    null,
  )
  const failed = state && !state.ok ? state : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sign in again</DialogTitle>
          <DialogDescription>
            Your session has ended. Your changes are still here: sign in, then save them.
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="sign-in-again-email">Email</Label>
            <Input
              id="sign-in-again-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              defaultValue={failed?.email}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="sign-in-again-password">Password</Label>
            <Input
              id="sign-in-again-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
          </div>
          {failed && (
            <p className="text-sm text-destructive" role="alert">
              {signInMessages[failed.error]}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            Sign in
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
