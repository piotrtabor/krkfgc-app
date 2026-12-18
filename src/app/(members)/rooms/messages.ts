import type { CommandError } from '@/rooms/commands'

/** What the rooms page's forms say for a refused room command. */
export const roomErrorMessages: Partial<Record<CommandError, string>> = {
  unauthenticated: 'Your session has ended. Reload the page to sign in again.',
  'not-found': 'This room no longer exists.',
  forbidden: 'Only the member who created this room, or an admin, can delete it.',
  'no-theme': 'That theme no longer exists. Pick another one.',
  'no-game': 'No games exist yet. Run `pnpm seed`.',
}
