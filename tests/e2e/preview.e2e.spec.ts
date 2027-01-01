import { expect, type Page, test } from '@playwright/test'

import { createRoom, PHONE, pickGame } from './member'

// The desktop scoreboard tab draws the draft on the game's screenshot (D2).
// Playwright's default window, 1280 px wide, is a desktop.

const preview = (page: Page) => page.getByTestId('scoreboard-preview')

async function newRoom(page: Page) {
  const slug = `e2e-preview-${Date.now().toString(36)}`
  await createRoom(page, 'E2E preview room', slug)
  await expect(page).toHaveURL(`/r/${slug}/dashboard`)
  return slug
}

test('a desktop shows the preview, a phone the plain form', async ({ page }) => {
  const slug = await newRoom(page)
  await expect(preview(page)).toBeVisible()
  await expect(page.getByRole('group', { name: 'P1' })).toBeHidden()

  await page.setViewportSize(PHONE)
  await page.goto(`/r/${slug}/dashboard`)
  await expect(page.getByRole('group', { name: 'P1' })).toBeVisible()
  await expect(preview(page)).toBeHidden()
})

test('typing in the preview draws the draft before Save, shrinking a long name', async ({
  page,
}) => {
  await newRoom(page)
  const name = preview(page).getByLabel('P1 name')
  // The field's box holds the font size the stream would use.
  const fontSize = () =>
    name.evaluate((el) => Number.parseFloat(getComputedStyle(el.parentElement!).fontSize))
  expect(await fontSize()).toBe(26)

  await name.fill('W'.repeat(30))

  expect(await fontSize()).toBeLessThan(26)
  await expect(preview(page).getByText('DRAFT!')).toBeVisible()
  await expect(page.getByTestId('last-saved')).toHaveText('Not saved yet')
})

test("a field's error says which box it belongs to", async ({ page }) => {
  await newRoom(page)
  await preview(page).getByLabel('Title').fill('T'.repeat(65))
  await page.getByRole('button', { name: 'Save', exact: true }).click()

  await expect(page.getByText('Title: A title is at most 64 characters')).toBeVisible()
})

test('switching the game swaps the screenshot and moves the boxes to its HUD layout', async ({
  page,
}) => {
  await newRoom(page)
  const p1Top = async () => (await preview(page).getByTestId('p1').boundingBox())!.y
  const screenshot = preview(page).getByTestId('preview-screenshot')

  await pickGame(page, 'Tekken 8')
  const tekken = { top: await p1Top(), src: await screenshot.getAttribute('src') }

  await pickGame(page, 'Spectral vs Generation')

  // playersTop 14 → 80 on the canvas, half that in the preview.
  await expect.poll(p1Top).toBeCloseTo(tekken.top + 33, 0)
  await expect(screenshot).not.toHaveAttribute('src', tekken.src!)
})

test('on a desktop, + and − under the preview change the scores in it (D12)', async ({ page }) => {
  await newRoom(page)
  await page.getByRole('button', { name: 'Add 1 to P1' }).dblclick()
  await page.getByRole('button', { name: 'Take 1 from P1' }).click()
  await page.getByRole('button', { name: 'Add 1 to P2' }).dblclick()

  await expect(preview(page).getByLabel('P1 score')).toHaveValue('1')
  await expect(preview(page).getByLabel('P2 score')).toHaveValue('2')
  await expect(preview(page).getByText('DRAFT!')).toBeVisible()
})
