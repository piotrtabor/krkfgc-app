import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { requireMember } from '@/access/member'
import { safeNext } from '@/access/next'

import { LoginForm } from './LoginForm'

export const dynamic = 'force-dynamic'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  const next = safeNext((await searchParams).next)
  // Already signed in, such as from a second tab: skip the form.
  if (await requireMember(await headers())) redirect(next)

  return (
    <main className="page">
      <h1>Sign in</h1>
      <p>No account? Ask an admin to create one for you.</p>
      <LoginForm next={next} />
    </main>
  )
}
