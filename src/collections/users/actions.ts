'use server'

import { type LinkRequest, makePasswordLink } from '@/access/passwordLink'
import { actingMember } from '@/access/session'

// A one-line adapter over the command, which checks the admin role.
export async function makePasswordLinkAction(input: LinkRequest) {
  return makePasswordLink(await actingMember(), input)
}
