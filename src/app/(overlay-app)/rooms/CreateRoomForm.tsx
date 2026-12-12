'use client'

import { useActionState } from 'react'

import { createRoomAction, type CreateRoomState } from './actions'

const messages: Record<string, string> = {
  unauthenticated: 'Your session has ended. Reload the page to sign in again.',
  'no-theme': 'The default theme is missing. Run `pnpm seed`.',
  'no-game': 'No games exist yet. Run `pnpm seed`.',
}

export function CreateRoomForm() {
  const [state, action, pending] = useActionState<CreateRoomState, FormData>(
    createRoomAction,
    null,
  )

  return (
    <form action={action}>
      <label>
        Name
        <input name="name" required maxLength={60} placeholder="Stacja 1" />
        {state?.details?.name && <span className="error">{state.details.name}</span>}
      </label>
      <label>
        Slug (used in the overlay URLs, can&apos;t be changed later)
        <input name="slug" required maxLength={40} placeholder="stacja-1" />
        {state?.details?.slug && <span className="error">{state.details.slug}</span>}
      </label>
      {state && messages[state.error] && <p className="error">{messages[state.error]}</p>}
      <button type="submit" disabled={pending}>
        Create room
      </button>
    </form>
  )
}
