import { signOutAction } from './actions'

/** "Signed in as …" with a sign-out button that looks like a link. */
export function SignOutButton({ displayName }: { displayName: string }) {
  return (
    <form action={signOutAction} className="sign-out">
      <span>Signed in as {displayName}</span>
      <button type="submit">Sign out</button>
    </form>
  )
}
