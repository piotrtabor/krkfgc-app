import { z } from 'zod'

import { getPayloadClient } from '@/lib/payload'
import { siteUrl } from '@/lib/siteUrl'

import type { Actor } from './actor'
import { type SessionCookie, sessionCookie } from './member'
import { MIN_PASSWORD_LENGTH } from './passwordRules'

const HOUR = 60 * 60 * 1000

/** How long each kind of link works, in milliseconds (M8). */
const LIFETIME = { invite: 7 * 24 * HOUR, reset: HOUR }

const LinkRequest = z.object({
  userId: z.number().int().positive(),
  kind: z.enum(['invite', 'reset']),
})

export type LinkRequest = z.infer<typeof LinkRequest>

export type MakeLinkError = 'unauthenticated' | 'forbidden' | 'invalid' | 'not-found'

export type MakeLinkResult = { ok: true; url: string } | { ok: false; error: MakeLinkError }

/**
 * A one-time link for a member to set their own password, replacing any
 * earlier one. The admin sends it by hand: the app sends no email (0004).
 */
export async function makePasswordLink(
  actor: Actor | null,
  input: unknown,
): Promise<MakeLinkResult> {
  if (!actor) return { ok: false, error: 'unauthenticated' }
  if (!actor.isAdmin) return { ok: false, error: 'forbidden' }
  const parsed = LinkRequest.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'invalid' }
  const { userId, kind } = parsed.data

  const payload = await getPayloadClient()
  const user = await payload.findByID({
    collection: 'users',
    id: userId,
    disableErrors: true,
    overrideAccess: true,
  })
  if (!user) return { ok: false, error: 'not-found' }

  const token = await payload.forgotPassword({
    collection: 'users',
    data: { email: user.email },
    disableEmail: true,
    expiration: LIFETIME[kind],
  })
  // Payload answers null, not an error, when no account has the email: the
  // member was deleted just now.
  if (!token) return { ok: false, error: 'not-found' }
  return { ok: true, url: siteUrl(`/set-password/${token}`) }
}

/**
 * Whose account a link is for, or null when it no longer works. Looking
 * doesn't use the link up, so a chat app's link preview can't spend it.
 */
export async function passwordLinkOwner(token: string): Promise<{ email: string } | null> {
  if (!token) return null
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'users',
    // The same test as Payload's own resetPassword.
    where: {
      resetPasswordToken: { equals: token },
      resetPasswordExpiration: { greater_than: new Date().toISOString() },
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return docs[0] ? { email: docs[0].email } : null
}

const NewPassword = z.object({
  token: z.string().min(1),
  password: z.string(),
})

export type SetPasswordError = 'invalid-link' | 'too-short'

export type SetPasswordResult =
  { ok: true; cookie: SessionCookie } | { ok: false; error: SetPasswordError }

/**
 * Sets the password of the link's member and signs them in. Payload ends
 * the member's other sessions, and the link stops working.
 */
export async function setPassword(input: unknown): Promise<SetPasswordResult> {
  const parsed = NewPassword.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'invalid-link' }
  if (parsed.data.password.length < MIN_PASSWORD_LENGTH) return { ok: false, error: 'too-short' }

  const payload = await getPayloadClient()
  try {
    const { token } = await payload.resetPassword({
      collection: 'users',
      data: parsed.data,
      overrideAccess: true,
    })
    return { ok: true, cookie: await sessionCookie(token!) }
  } catch (error) {
    // Payload's answer to a used, replaced or expired token.
    if ((error as { status?: number }).status === 403) return { ok: false, error: 'invalid-link' }
    throw error
  }
}
