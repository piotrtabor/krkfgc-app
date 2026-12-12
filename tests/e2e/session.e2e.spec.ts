import { type BrowserContext, expect, test } from '@playwright/test'

async function sessionExpires(context: BrowserContext) {
  const cookie = (await context.cookies()).find((c) => c.name === 'payload-token')
  return cookie?.expires ?? 0
}

// Saves keep a busy member signed in; page loads only check (0055).
test('a save extends the session cookie by another 3 days', async ({ page, context }) => {
  const slug = `e2e-session-${Date.now().toString(36)}`
  await page.goto('/rooms')
  await page.getByLabel('Name').fill('E2E session room')
  await page.getByLabel(/^Slug/).fill(slug)
  await page.getByRole('button', { name: 'Create room' }).click()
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
