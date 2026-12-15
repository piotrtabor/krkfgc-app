'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { sessionCookieName, signOut } from '@/access/member'
import { safeNext } from '@/access/next'
import { type SignInError, signIn } from '@/access/signIn'

// The email comes back so the form can show it again: React resets a form
// after its action runs.
export type LoginState = { error: SignInError; email: string } | null

/** A thin adapter over signIn: sets the session cookie, or says why not. */
async function signInFromForm(
  form: FormData,
): Promise<{ error: SignInError; email: string } | null> {
  const result = await signIn(
    { email: form.get('email'), password: form.get('password') },
    await headers(),
  )
  if (!result.ok) return { error: result.error, email: String(form.get('email') ?? '') }
  ;(await cookies()).set(result.cookie)
  return null
}

// Signed in, go back where the member came from (0046).
export async function loginAction(_previous: LoginState, form: FormData): Promise<LoginState> {
  const failed = await signInFromForm(form)
  if (failed) return failed
  redirect(safeNext(form.get('next')))
}

export type SignInAgainState =
  { ok: true } | { ok: false; error: SignInError; email: string } | null

// The dashboard's sign-in dialog, when the session expired (0030). It stays
// on the page, so the drafts stay.
export async function signInAgainAction(
  _previous: SignInAgainState,
  form: FormData,
): Promise<SignInAgainState> {
  const failed = await signInFromForm(form)
  return failed ? { ok: false, ...failed } : { ok: true }
}

// A POST from a form, never a link: Next.js prefetches links, and another
// site could trigger a sign-out link too.
export async function signOutAction(): Promise<void> {
  await signOut(await headers())
  ;(await cookies()).delete(await sessionCookieName())
  redirect('/login')
}
