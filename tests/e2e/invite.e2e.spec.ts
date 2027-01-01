import { expect, test } from '@playwright/test'

import { adminCredentials, signInAs, SIGNED_OUT } from './member'

test.use({ storageState: SIGNED_OUT })

// The whole invite (M8), through Payload's real create form: an upgrade that
// renames its fields would break the "Random password" button silently.
test('an admin invites a member, who sets a password and signs in with it', async ({
  browser,
  page: admin,
}) => {
  const email = `e2e-invite-${Date.now().toString(36)}@example.com`
  const password = 'chosen-by-the-member'

  await admin.goto('/login')
  await signInAs(admin, adminCredentials())
  await expect(admin).toHaveURL('/rooms')

  await admin.goto('/admin/collections/users/create')
  await admin.locator('#field-email').fill(email)
  await admin.locator('#field-displayName').fill('E2E invited')
  await admin.getByRole('button', { name: 'Random password' }).click()
  await expect(admin.getByText('Filled in.')).toBeVisible()
  await admin.locator('#action-save').click()

  const inviteButton = admin.getByRole('button', { name: 'Invite link (7 days)' })
  await expect(inviteButton).toBeVisible()
  await admin.locator('#field-displayName').fill('Not saved yet')
  await inviteButton.click()
  const link = (await admin.getByText(/\/set-password\/[0-9a-f]{40}$/).textContent())!

  // Another browser: the member's own.
  const member = await (await browser.newContext({ storageState: SIGNED_OUT })).newPage()
  await member.goto(new URL(link).pathname)
  await expect(member.getByLabel('Email')).toHaveValue(email)
  await member.getByLabel('New password').fill(password)
  await member.getByRole('button', { name: 'Set password' }).click()
  await expect(member).toHaveURL('/rooms')
  await expect(member.getByText('Signed in as E2E invited')).toBeVisible()

  await member.getByRole('button', { name: 'Sign out' }).click()
  await expect(member).toHaveURL('/login')
  await signInAs(member, { email, password })
  await expect(member).toHaveURL('/rooms')

  // Making the link kept what the admin was still typing. Checked this late
  // because the page would re-render a moment after the link shows.
  await expect(admin.locator('#field-displayName')).toHaveValue('Not saved yet')

  // The link is used up.
  await member.goto(new URL(link).pathname)
  await expect(member.getByText('This link is no longer valid.')).toBeVisible()
  await expect(member.getByLabel('New password')).toHaveCount(0)
})
