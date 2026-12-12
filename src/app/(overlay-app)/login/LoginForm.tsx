'use client'

import { useActionState } from 'react'

import type { SignInError } from '@/access/signIn'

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
    <form action={action}>
      <input type="hidden" name="next" value={next} />
      <label>
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="username"
          defaultValue={state?.email}
        />
      </label>
      <label>
        Password
        <input name="password" type="password" required autoComplete="current-password" />
      </label>
      {state && (
        <p className="error" role="alert">
          {messages[state.error]}
        </p>
      )}
      <button type="submit" disabled={pending}>
        Sign in
      </button>
    </form>
  )
}
