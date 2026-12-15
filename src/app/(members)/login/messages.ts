import type { SignInError } from '@/access/signIn'

/** What a member reads when signing in fails, on the login page and in the dashboard's dialog. */
export const signInMessages: Record<SignInError, string> = {
  invalid: 'Wrong email or password.',
  locked:
    'This account is locked for 10 minutes after too many failed logins. Wait, or ask an admin to unlock it.',
  'rate-limited': 'Too many failed logins from this network. Try again in 15 minutes.',
}
