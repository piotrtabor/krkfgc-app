import { expect, test } from '@playwright/test'

import { createRoom } from './member'

// The rooms list shows the newest room first, so the one just set up is
// always at the top.
test('the rooms list shows the newest room first', async ({ page }) => {
  const stamp = Date.now().toString(36)
  // Names chosen so that sorting by name would put the newer room last.
  for (const [name, slug] of [
    ['A older room', `e2e-older-${stamp}`],
    ['Z newer room', `e2e-newer-${stamp}`],
  ]) {
    await createRoom(page, name, slug)
    await expect(page).toHaveURL(`/r/${slug}/dashboard`)
  }

  await page.goto('/rooms')
  // Row 0 is the table's header.
  const newest = page.getByRole('row').nth(1)
  await expect(newest).toContainText(`e2e-newer-${stamp}`)
  await expect(page.getByRole('row').nth(2)).toContainText(`e2e-older-${stamp}`)

  // Each row's actions are icons, named for screen readers.
  await expect(newest.getByRole('link', { name: 'Preview overlay' })).toHaveAttribute(
    'href',
    `/r/e2e-newer-${stamp}/scoreboard`,
  )
  await newest.getByRole('link', { name: 'Dashboard' }).click()
  await expect(page).toHaveURL(`/r/e2e-newer-${stamp}/dashboard`)
})
