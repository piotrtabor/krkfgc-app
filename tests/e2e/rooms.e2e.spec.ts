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

// At an event, a member finds a station's room by typing part of its name
// or slug. The search lives in the URL, so it can be bookmarked.
test('searching the rooms list by name or slug', async ({ page }) => {
  const stamp = Date.now().toString(36)
  await createRoom(page, `Stacja ${stamp}`, `stacja-${stamp}`)
  await createRoom(page, `Finals ${stamp}`, `finals-${stamp}`)

  await page.goto('/rooms')
  await page.getByRole('searchbox', { name: 'Search rooms' }).fill(`stacja-${stamp}`)
  await page.getByRole('searchbox', { name: 'Search rooms' }).press('Enter')
  await expect(page).toHaveURL(`/rooms?q=stacja-${stamp}`)
  // The header row plus one room.
  await expect(page.getByRole('row')).toHaveCount(2)
  await expect(page.getByRole('row').nth(1)).toContainText(`stacja-${stamp}`)

  // By name, in any case.
  await page.goto(`/rooms?q=FINALS ${stamp}`)
  await expect(page.getByRole('row')).toHaveCount(2)
  await expect(page.getByRole('row').nth(1)).toContainText(`finals-${stamp}`)

  await page.goto(`/rooms?q=nothing-${stamp}`)
  await expect(page.getByText('No rooms match')).toBeVisible()
})

// Members paste a slug or an overlay URL into OBS or a chat, so both copy
// with one click (the full https URL, ready for an OBS browser source).
test('the slug and the scoreboard URL copy with one click', async ({ page, context, baseURL }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const slug = `e2e-copy-${Date.now().toString(36)}`
  await createRoom(page, 'E2E copy room', slug)
  await expect(page).toHaveURL(`/r/${slug}/dashboard`)
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText())
  const overlayUrl = `${baseURL}/r/${slug}/scoreboard`

  await page.goto(`/rooms?q=${slug}`)
  const row = page.getByRole('row').nth(1)
  await row.getByRole('button', { name: `Copy slug ${slug}` }).click()
  await expect.poll(clipboard).toBe(slug)
  await row.getByRole('button', { name: 'Copy scoreboard URL' }).click()
  await expect.poll(clipboard).toBe(overlayUrl)

  await page.goto(`/r/${slug}/dashboard`)
  await page.evaluate(() => navigator.clipboard.writeText(''))
  await page.getByRole('button', { name: 'Copy scoreboard URL' }).click()
  await expect.poll(clipboard).toBe(overlayUrl)
})
