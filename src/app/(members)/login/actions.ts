'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { sessionCookieName, signOut } from '@/access/member'
import { safeNext } from '@/access/next'
import { type SignInError, signIn } from '@/access/signIn'

// The email comes back so the form can show it again: React resets a form
// after its action runs.
export type LoginState = { error: SignInError; email: string } | null

// A thin adapter over signIn: set the cookie, then go back where the
// member came from (0046).
export async function loginAction(_previous: LoginState, form: FormData): Promise<LoginState> {
  const result = await signIn(
    { email: form.get('email'), password: form.get('password') },
    await headers(),
  )
  if (!result.ok) return { error: result.error, email: String(form.get('email') ?? '') }
  ;(await cookies()).set(result.cookie)
  redirect(safeNext(form.get('next')))
}

export type SignInAgainState =
  { ok: true } | { ok: false; error: SignInError; email: string } | null

// The dashboard's sign-in dialog, when a save finds the session expired
// (0030). Like loginAction, but it stays on the page, so the draft stays.
export async function signInAgainAction(
  _previous: SignInAgainState,
  form: FormData,
): Promise<SignInAgainState> {
  const result = await signIn(
    { email: form.get('email'), password: form.get('password') },
    await headers(),
  )
  if (!result.ok) {
    return { ok: false, error: result.error, email: String(form.get('email') ?? '') }
  }
  ;(await cookies()).set(result.cookie)
  return { ok: true }
}

// A POST from a form, never a link: Next.js prefetches links, and another
// site could trigger a sign-out link too.
export async function signOutAction(): Promise<void> {
  await signOut(await headers())
  ;(await cookies()).delete(await sessionCookieName())
  redirect('/login')
}
