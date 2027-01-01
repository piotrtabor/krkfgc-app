'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { setPassword, type SetPasswordError } from '@/access/passwordLink'

export type SetPasswordState = { error: SetPasswordError } | null

/** A thin adapter over setPassword: signs the member in, or says why not. */
export async function setPasswordAction(
  _previous: SetPasswordState,
  form: FormData,
): Promise<SetPasswordState> {
  const result = await setPassword({ token: form.get('token'), password: form.get('password') })
  if (!result.ok) return { error: result.error }
  ;(await cookies()).set(result.cookie)
  redirect('/rooms')
}
