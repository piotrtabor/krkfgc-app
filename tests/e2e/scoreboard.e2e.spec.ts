import { expect, test } from '@playwright/test'

import { createRoom, SIGNED_OUT, PHONE } from './member'

// These type into the plain form, which a phone shows (issue 06).
test.use({ viewport: PHONE })

// OBS is often set up before the room exists (0048, O10).
test('an overlay opened before its room exists starts drawing once the room is created', async ({
  browser,
}) => {
  const slug = `e2e-not-yet-${Date.now().toString(36)}`
  const overlay = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    storageState: SIGNED_OUT,
  })
  await overlay.goto(`/r/${slug}/scoreboard`)
  // Transparent: nothing drawn, and no error text that could end up on stream.
  await expect(overlay.locator('body')).toHaveText('')
  await expect(overlay.getByTestId('p1-score')).toHaveCount(0)

  const dashboard = await browser.newPage()
  await createRoom(dashboard, 'E2E not-yet room', slug)
  await expect(dashboard).toHaveURL(`/r/${slug}/dashboard`)

  // No reload: the feed that waited on the slug gets the new room.
  await expect(overlay.getByTestId('p1-score')).toHaveText('0')
})

// The tracer bullet (0039): a save on the dashboard appears on the
// scoreboard overlay, live, without reloading the overlay.
test('a dashboard save appears on the scoreboard overlay', async ({ browser }) => {
  const slug = `e2e-${Date.now().toString(36)}`

  const dashboard = await browser.newPage()
  await createRoom(dashboard, 'E2E room', slug)
  await expect(dashboard).toHaveURL(`/r/${slug}/dashboard`)

  // Signed out, like OBS: overlays are public (0002).
  const overlay = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    storageState: SIGNED_OUT,
  })
  await overlay.goto(`/r/${slug}/scoreboard`)
  await expect(overlay.getByTestId('p1-score')).toHaveText('0')
  // A new room shows the oldest logo, the seed's first (issue 09, Decisions).
  await expect(overlay.getByTestId('scoreboard-logo')).toHaveAttribute('src', /bijatyki/)

  await dashboard.getByRole('combobox', { name: 'Title preset' }).click()
  await dashboard.getByRole('option', { name: 'KRK FGC SF6 Swiss' }).click()
  await expect(dashboard.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue(
    'KRK FGC SF6 Swiss',
  )

  const p1 = dashboard.getByRole('group', { name: 'P1' })
  const p2 = dashboard.getByRole('group', { name: 'P2' })
  await p1.getByLabel('Name').fill('Daigo')
  await p1.getByLabel('Score').fill('2')
  await p2.getByLabel('Name').fill('Justin')
  await p2.getByLabel('Score').fill('1')
  await dashboard.getByRole('combobox', { name: 'Logo' }).click()
  await dashboard.getByRole('option', { name: 'kusoge' }).click()
  await dashboard.getByRole('button', { name: 'Save' }).click()
  await expect(dashboard.getByRole('status')).toHaveText('Saved')

  await expect(overlay.getByTestId('title')).toHaveText('KRK FGC SF6 Swiss')
  await expect(overlay.getByTestId('p1-name')).toHaveText('Daigo')
  await expect(overlay.getByTestId('p1-score')).toHaveText('2')
  await expect(overlay.getByTestId('p2-name')).toHaveText('Justin')
  await expect(overlay.getByTestId('p2-score')).toHaveText('1')
  // Payload adds -1, -2… when a file of that name is already stored.
  await expect(overlay.getByTestId('scoreboard-logo')).toHaveAttribute(
    'src',
    /kusoge(-\d+)?\.png\?v=\d+$/,
  )
})
