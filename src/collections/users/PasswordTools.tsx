'use client'

import { Button, toast, useAuth, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useState, useTransition } from 'react'

import type { LinkRequest, MakeLinkError } from '@/access/passwordLink'
import { isAdmin } from '@/access/roles'

import { makePasswordLinkAction } from './actions'

const errorMessages: Record<MakeLinkError, string> = {
  unauthenticated: 'Your session has ended. Sign in again.',
  forbidden: 'Only an admin can make a link.',
  invalid: "The link couldn't be made. Reload the page and try again.",
  'not-found': 'This member no longer exists.',
}

/**
 * The password part of a member's page in /admin (issue 18): a random
 * password while creating the member, then the links to send them.
 */
export function PasswordTools() {
  const { id } = useDocumentInfo()
  const { user } = useAuth()
  // A member sees their own account in /admin too, without these. This only
  // hides the buttons; makePasswordLink refuses.
  if (!isAdmin(user)) return null

  return (
    <div className="field-type">
      {id === undefined ? <RandomPassword /> : <PasswordLinks userId={Number(id)} />}
    </div>
  )
}

function RandomPassword() {
  const dispatch = useFormFields(([, dispatchFields]) => dispatchFields)
  const [filled, setFilled] = useState(false)

  const fill = () => {
    const value = crypto.randomUUID() + crypto.randomUUID()
    // The names of the two password fields in Payload's create form.
    for (const path of ['password', 'confirm-password']) {
      dispatch({ type: 'UPDATE', path, value, valid: true })
    }
    setFilled(true)
  }

  return (
    <>
      <Button type="button" buttonStyle="secondary" margin={false} onClick={fill}>
        Random password
      </Button>
      <p className="field-description" aria-live="polite" style={{ marginTop: 8 }}>
        {filled
          ? 'Filled in. Save the member, then make an invite link here.'
          : 'For a member who will choose their own password with an invite link.'}
      </p>
    </>
  )
}

function PasswordLinks({ userId }: { userId: number }) {
  const [url, setUrl] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const make = (kind: LinkRequest['kind']) =>
    startTransition(async () => {
      const result = await makePasswordLinkAction({ userId, kind })
      if (result.ok) setUrl(result.url)
      else toast.error(errorMessages[result.error])
    })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url!)
      toast.success('Link copied')
    } catch {
      toast.error("Couldn't copy. Select the link and copy it by hand.")
    }
  }

  return (
    <>
      <p className="field-description" style={{ marginBottom: 8 }}>
        A link lets the member set their own password, once. Send it to them yourself. A new link
        replaces the old one.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--base)' }}>
        <Button
          type="button"
          buttonStyle="secondary"
          margin={false}
          disabled={pending}
          onClick={() => make('invite')}
        >
          Invite link (7 days)
        </Button>
        <Button
          type="button"
          buttonStyle="secondary"
          margin={false}
          disabled={pending}
          onClick={() => make('reset')}
        >
          Reset link (1 hour)
        </Button>
      </div>
      {url && (
        <div aria-live="polite" style={{ marginTop: 'var(--base)' }}>
          <code style={{ display: 'block', overflowWrap: 'anywhere' }}>{url}</code>
          <Button type="button" onClick={copy}>
            Copy link
          </Button>
        </div>
      )}
    </>
  )
}
