import { expect, test } from '@playwright/test'

// OBS paints the server HTML before React loads. If the canvas were scaled
// only by React, a 720p source would first show the overlay at 1920×1080,
// cropped, on stream (0018).
test('the overlay canvas is scaled before React loads', async ({ browser }) => {
  const slug = `e2e-canvas-${Date.now().toString(36)}`

  const dashboard = await browser.newPage()
  await dashboard.goto('/rooms')
  await dashboard.getByLabel('Name').fill('E2E canvas room')
  await dashboard.getByLabel(/^Slug/).fill(slug)
  await dashboard.getByRole('button', { name: 'Create room' }).click()
  await expect(dashboard).toHaveURL(`/r/${slug}/dashboard`)

  const overlay = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  // Blocking Next.js's bundles keeps the page in its before-React state.
  await overlay.route('**/_next/static/**', (route) => route.abort())
  await overlay.goto(`/r/${slug}/scoreboard`)

  const canvas = overlay.getByTestId('overlay-canvas')
  await expect.poll(async () => (await canvas.boundingBox())?.width).toBe(1280)
  expect((await canvas.boundingBox())?.height).toBe(720)

  // OBS can resize a source while it is live.
  await overlay.setViewportSize({ width: 1920, height: 1080 })
  await expect.poll(async () => (await canvas.boundingBox())?.width).toBe(1920)
})

test('the overlay canvas is scaled after a client-side navigation, without hydration errors', async ({
  browser,
}) => {
  const slug = `e2e-canvas-nav-${Date.now().toString(36)}`

  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/rooms')
  await page.getByLabel('Name').fill('E2E canvas nav room')
  await page.getByLabel(/^Slug/).fill(slug)
  await page.getByRole('button', { name: 'Create room' }).click()
  await expect(page).toHaveURL(`/r/${slug}/dashboard`)

  // The dashboard's overlay link navigates without a full page load.
  await page.getByRole('link', { name: `/r/${slug}/scoreboard` }).click()
  await expect(page).toHaveURL(`/r/${slug}/scoreboard`)

  const canvas = page.getByTestId('overlay-canvas')
  await expect.poll(async () => (await canvas.boundingBox())?.width).toBe(1280)
  expect(errors).toEqual([])
})
