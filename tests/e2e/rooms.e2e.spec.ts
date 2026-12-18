import { expect, type Page, test } from '@playwright/test'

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
// with one click (the full https URL, ready for an OBS browser source). The
// row copies the slug; the URLs are in its details (below) and the dashboard.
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

  await page.goto(`/r/${slug}/dashboard`)
  await page.getByRole('button', { name: 'Copy scoreboard URL' }).click()
  await expect.poll(clipboard).toBe(overlayUrl)
})

/** Opens a room's details panel on /rooms, found by its slug. */
async function openDetails(page: Page, slug: string) {
  await page.goto(`/rooms?q=${slug}`)
  const details = page.getByRole('region', { name: /^Details of/ })
  // Click until React has hydrated the row, as for the New room dialog.
  await expect(async () => {
    await page.getByRole('row').nth(1).getByRole('button', { name: 'Details', exact: true }).click()
    await expect(details).toBeVisible({ timeout: 1_000 })
  }).toPass()
  return details
}

// Setting up a station: the details panel holds what OBS needs, the browser
// source size and both overlay URLs, and the dashboard URL for a phone
// (R1, R2; issue 04, Decisions).
test("a room's details: creator, theme, OBS size and three addresses", async ({
  page,
  context,
  baseURL,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const slug = `e2e-details-${Date.now().toString(36)}`
  await createRoom(page, 'E2E details room', slug, 'krashout')
  await expect(page).toHaveURL(`/r/${slug}/dashboard`)

  const details = await openDetails(page, slug)
  await expect(details).toContainText('E2E member')
  await expect(details).toContainText('krashout')
  await expect(details).toContainText('1920 × 1080')

  const clipboard = () => page.evaluate(() => navigator.clipboard.readText())
  for (const [label, path] of [
    ['Copy scoreboard URL', 'scoreboard'],
    ['Copy break URL', 'break'],
    ['Copy dashboard URL', 'dashboard'],
  ]) {
    await details.getByRole('button', { name: label }).click()
    await expect.poll(clipboard).toBe(`${baseURL}/r/${slug}/${path}`)
  }
})

test('renaming a room keeps its slug (R5)', async ({ page }) => {
  const slug = `e2e-rename-${Date.now().toString(36)}`
  await createRoom(page, 'E2E old name', slug)
  await expect(page).toHaveURL(`/r/${slug}/dashboard`)

  const details = await openDetails(page, slug)
  await details.getByRole('button', { name: 'Rename' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Name')).toHaveValue('E2E old name')
  await dialog.getByLabel('Name').fill('E2E new name')
  await dialog.getByRole('button', { name: 'Save name' }).click()

  await expect(dialog).toBeHidden()
  const row = page.getByRole('row').nth(1)
  await expect(row).toContainText('E2E new name')
  await expect(row).toContainText(slug)
})

test('deleting a room asks first, then removes it (R6)', async ({ page }) => {
  const slug = `e2e-delete-${Date.now().toString(36)}`
  await createRoom(page, 'E2E doomed room', slug)
  await expect(page).toHaveURL(`/r/${slug}/dashboard`)

  const details = await openDetails(page, slug)
  await details.getByRole('button', { name: 'Delete' }).click()
  const confirm = page.getByRole('alertdialog')
  await expect(confirm).toContainText('Delete “E2E doomed room”?')
  await expect(confirm).toContainText(`Overlays using ${slug} go blank`)
  await confirm.getByRole('button', { name: 'Delete room' }).click()

  await expect(page.getByText(`No rooms match “${slug}”.`)).toBeVisible()
})
