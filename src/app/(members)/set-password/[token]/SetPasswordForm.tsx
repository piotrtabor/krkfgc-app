'use client'

import { useActionState } from 'react'

import { MIN_PASSWORD_LENGTH } from '@/access/passwordRules'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { setPasswordAction, type SetPasswordState } from './actions'
import { setPasswordMessages } from './messages'

export function SetPasswordForm({ token, email }: { token: string; email: string }) {
  const [state, action, pending] = useActionState<SetPasswordState, FormData>(
    setPasswordAction,
    null,
  )

  return (
    <form action={action} className="grid max-w-sm gap-4">
      <input type="hidden" name="token" value={token} />
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        {/* Not sent: the link decides the account. It tells the member which
            email to sign in with, and password managers save it. */}
        <Input id="email" type="email" value={email} readOnly autoComplete="username" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">New password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          autoComplete="new-password"
          aria-describedby="password-hint"
        />
        <p id="password-hint" className="text-sm text-muted-foreground">
          At least {MIN_PASSWORD_LENGTH} characters.
        </p>
      </div>
      {state && (
        <p className="text-sm text-destructive" role="alert">
          {setPasswordMessages[state.error]}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        Set password
      </Button>
    </form>
  )
}
