'use client'

import { useActionState } from 'react'

import type { SignInError } from '@/access/signIn'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { loginAction, type LoginState } from './actions'

const messages: Record<SignInError, string> = {
  invalid: 'Wrong email or password.',
  locked:
    'This account is locked for 10 minutes after too many failed logins. Wait, or ask an admin to unlock it.',
  'rate-limited': 'Too many failed logins from this network. Try again in 15 minutes.',
}

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, null)

  return (
    <form action={action} className="grid max-w-sm gap-4">
      <input type="hidden" name="next" value={next} />
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="username"
          defaultValue={state?.email}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
        />
      </div>
      {state && (
        <p className="text-sm text-destructive" role="alert">
          {messages[state.error]}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        Sign in
      </Button>
    </form>
  )
}
