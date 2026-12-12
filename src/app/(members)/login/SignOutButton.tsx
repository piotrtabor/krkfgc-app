import { Button } from '@/components/ui/button'

import { signOutAction } from './actions'

/** "Signed in as …" with a sign-out button that looks like a link. */
export function SignOutButton({ displayName }: { displayName: string }) {
  return (
    <form action={signOutAction} className="ml-auto flex items-center gap-1 text-sm">
      <span className="text-muted-foreground">Signed in as {displayName}</span>
      <Button type="submit" variant="link" size="sm">
        Sign out
      </Button>
    </form>
  )
}
