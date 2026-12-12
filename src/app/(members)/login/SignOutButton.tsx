import { LogOut } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { signOutAction } from './actions'

/** A form that POSTs, never a link: Next.js prefetches links (issue 02). */
export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <Button type="submit" variant="outline" size="icon" aria-label="Sign out" title="Sign out">
        <LogOut />
      </Button>
    </form>
  )
}
