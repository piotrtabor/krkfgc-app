import { expect, test } from '@playwright/test'

import { createRoom, MEMBER_SESSION, memberCredentials, SIGNED_OUT, signIn } from './member'

test.use({ storageState: SIGNED_OUT })

// A bookmarked dashboard works in one step: sign in, and you're back (0046).
test('a signed-out visitor to a dashboard signs in and lands back on it', async ({
  browser,
  page,
}) => {
  const slug = `e2e-login-${Date.now().toString(36)}`
  const member = await browser.newContext({ storageState: MEMBER_SESSION })
  const setup = await member.newPage()
  await createRoom(setup, 'E2E login room', slug)
  await expect(setup).toHaveURL(`/r/${slug}/dashboard`)
  await member.close()

  await page.goto(`/r/${slug}/dashboard`)
  await expect(page).toHaveURL(`/login?next=${encodeURIComponent(`/r/${slug}/dashboard`)}`)
  await signIn(page)
  await expect(page).toHaveURL(`/r/${slug}/dashboard`)
  await expect(page.getByRole('heading', { name: `Dashboard: ${slug}` })).toBeVisible()
})

// `next` pointing at another site is ignored, so a crafted link can't send
// a member away after login (0046).
test('a login link that points at another site lands on /rooms', async ({ page }) => {
  await page.goto('/login?next=https://example.com')
  await signIn(page)
  await expect(page).toHaveURL('/rooms')
})

test('a wrong password shows an error and stays on /login', async ({ page }) => {
  await page.goto('/login')
  await signIn(page, 'not-the-password')
  // Scoped to the form: Next.js adds its own role="alert" route announcer.
  await expect(page.locator('form').getByRole('alert')).toHaveText('Wrong email or password.')
  await expect(page).toHaveURL('/login')
  // Only the password is typed again.
  await expect(page.getByLabel('Email')).toHaveValue(memberCredentials().email)
  await expect(page.getByLabel('Password')).toHaveValue('')
})

// Signs in fresh: signing out the shared session would sign out every
// test that runs after this one.
test('signing out from /rooms ends the session', async ({ page }) => {
  await page.goto('/login')
  await signIn(page)
  await expect(page).toHaveURL('/rooms')
  await expect(page.getByText('Signed in as E2E member')).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/login')

  await page.goto('/rooms')
  await expect(page).toHaveURL(`/login?next=${encodeURIComponent('/rooms')}`)
})

// Payload's own form there says an email was sent, and we send none (0004).
test('"Forgot password?" in /admin leads to /login, which says to ask an admin', async ({
  page,
}) => {
  await page.goto('/admin/login')
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await expect(page).toHaveURL('/login')
  await expect(page.getByText('No account, or forgot your password? Ask an admin.')).toBeVisible()
})
