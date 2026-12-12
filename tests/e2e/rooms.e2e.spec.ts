import { expect, test } from '@playwright/test'

// The rooms list shows the newest room first, so the one just set up is
// always at the top.
test('the rooms list shows the newest room first', async ({ page }) => {
  const stamp = Date.now().toString(36)
  // Names chosen so that sorting by name would put the newer room last.
  for (const [name, slug] of [
    ['A older room', `e2e-older-${stamp}`],
    ['Z newer room', `e2e-newer-${stamp}`],
  ]) {
    await page.goto('/rooms')
    await page.getByLabel('Name').fill(name)
    await page.getByLabel(/^Slug/).fill(slug)
    await page.getByRole('button', { name: 'Create room' }).click()
    await expect(page).toHaveURL(`/r/${slug}/dashboard`)
  }

  await page.goto('/rooms')
  await expect(page.getByRole('listitem').first()).toContainText(`e2e-newer-${stamp}`)
  await expect(page.getByRole('listitem').nth(1)).toContainText(`e2e-older-${stamp}`)
})
