'use server'

import { headers } from 'next/headers'

import { currentMember } from '@/access/member'
import { type LinkRequest, makePasswordLink } from '@/access/passwordLink'

// A one-line adapter over the command, which checks the admin role. It only
// checks the session, unlike our other actions (0055): extending it sets a
// cookie, which makes Next.js re-render the page, and Payload's form would
// then lose the admin's unsaved edits.
export async function makePasswordLinkAction(input: LinkRequest) {
  return makePasswordLink(await currentMember(await headers()), input)
}
