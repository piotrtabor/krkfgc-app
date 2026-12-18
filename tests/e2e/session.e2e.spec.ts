import { type BrowserContext, expect, test } from '@playwright/test'

import { createRoom, memberCredentials, draftMark, PHONE } from './member'

// These type into the plain form, which a phone shows (issue 06).
test.use({ viewport: PHONE })

async function sessionExpires(context: BrowserContext) {
  const cookie = (await context.cookies()).find((c) => c.name === 'payload-token')
  return cookie?.expires ?? 0
}

// Saves keep a busy member signed in; page loads only check (0055).
test('a save extends the session cookie by another 3 days', async ({ page, context }) => {
  const slug = `e2e-session-${Date.now().toString(36)}`
  await createRoom(page, 'E2E session room', slug)
  await expect(page).toHaveURL(`/r/${slug}/dashboard`)

  const before = await sessionExpires(context)
  // Cookie expiry has one-second precision.
  await page.waitForTimeout(1100)
  await page.getByRole('group', { name: 'P1' }).getByLabel('Score').fill('1')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status')).toHaveText('Saved')

  const after = await sessionExpires(context)
  expect(after).toBeGreaterThan(before)
  expect(after - Date.now() / 1000).toBeGreaterThan(3 * 24 * 3600 - 60)
})

// An expired session costs one sign-in, never the draft (0030).
test('a save after the session expired asks to sign in, keeping the draft', async ({
  page,
  context,
}) => {
  const slug = `e2e-expired-${Date.now().toString(36)}`
  await createRoom(page, 'E2E expired room', slug)
  await expect(page).toHaveURL(`/r/${slug}/dashboard`)

  const score = page.getByRole('group', { name: 'P1' }).getByLabel('Score')
  await score.fill('2')
  // The session ends while the member is editing.
  await context.clearCookies({ name: 'payload-token' })
  await page.getByRole('button', { name: 'Save' }).click()

  const dialog = page.getByRole('dialog', { name: 'Sign in again' })
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('Email').fill(memberCredentials().email)
  await dialog.getByLabel('Password').fill(memberCredentials().password)
  await dialog.getByRole('button', { name: 'Sign in' }).click()
  await expect(dialog).toBeHidden()

  // The member checks the draft and saves it themselves (issue 08, Decisions).
  await expect(score).toHaveValue('2')
  await expect(draftMark(page)).toBeVisible()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status')).toHaveText('Saved')
})
