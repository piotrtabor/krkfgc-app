import type { SetPasswordError } from '@/access/passwordLink'
import { PASSWORD_TOO_SHORT } from '@/access/passwordRules'

export const LINK_NO_LONGER_VALID = 'This link is no longer valid. Ask an admin for a new one.'

export const setPasswordMessages: Record<SetPasswordError, string> = {
  'invalid-link': LINK_NO_LONGER_VALID,
  'too-short': PASSWORD_TOO_SHORT,
}
