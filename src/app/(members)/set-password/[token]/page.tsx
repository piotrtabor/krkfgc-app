import { passwordLinkOwner } from '@/access/passwordLink'

import { MembersShell } from '../../MembersShell'
import { LINK_NO_LONGER_VALID } from './messages'
import { SetPasswordForm } from './SetPasswordForm'

export const dynamic = 'force-dynamic'

/**
 * Where an invite or reset link opens (M8). It works the same with or
 * without a session: the link says whose password is set.
 */
export default async function SetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const owner = await passwordLinkOwner(token)

  return (
    <MembersShell title="Set your password">
      {owner ? (
        <>
          <p className="text-muted-foreground">
            Choose the password you will sign in with. You will be signed in right away.
          </p>
          <SetPasswordForm token={token} email={owner.email} />
        </>
      ) : (
        <p>{LINK_NO_LONGER_VALID}</p>
      )}
    </MembersShell>
  )
}
