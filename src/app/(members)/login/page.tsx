import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { currentMember } from '@/access/member'
import { safeNext } from '@/access/next'

import { MembersShell } from '../MembersShell'
import { LoginForm } from './LoginForm'

export const dynamic = 'force-dynamic'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  const next = safeNext((await searchParams).next)
  // Already signed in, such as from a second tab: skip the form.
  if (await currentMember(await headers())) redirect(next)

  return (
    <MembersShell title="Sign in">
      <p className="text-muted-foreground">No account? Ask an admin to create one for you.</p>
      <LoginForm next={next} />
    </MembersShell>
  )
}
