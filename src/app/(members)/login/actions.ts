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

// A POST from a form, never a link: Next.js prefetches links, and another
// site could trigger a sign-out link too.
export async function signOutAction(): Promise<void> {
  await signOut(await headers())
  ;(await cookies()).delete(await sessionCookieName())
  redirect('/login')
}
