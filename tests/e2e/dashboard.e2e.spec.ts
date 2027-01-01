import { expect, type Page, test } from '@playwright/test'

import { createRoom, draftMark, game, MEMBER_SESSION, PHONE, pickGame, SIGNED_OUT } from './member'

// These type into the plain form, which a phone shows (issue 06).
test.use({ viewport: PHONE })

// Two browsers on one dashboard (D4–D6, D11). Both sign in as the seeded
// member: "someone else" is another tab, not another account (issue 05).
async function twoDashboards(browser: import('@playwright/test').Browser) {
  const slug = `e2e-${Date.now().toString(36)}`
  const a = await (await browser.newContext({ storageState: MEMBER_SESSION })).newPage()
  await createRoom(a, 'Two browsers', slug)
  await expect(a).toHaveURL(`/r/${slug}/dashboard`)
  const b = await (await browser.newContext({ storageState: MEMBER_SESSION })).newPage()
  await b.goto(`/r/${slug}/dashboard`)
  // The feed is open once the page has hydrated and connected.
  await expect(b.getByTestId('last-saved')).toHaveText('Not saved yet')
  return { slug, a, b }
}

const p1 = (page: Page) => page.getByRole('group', { name: 'P1' })

test('a save from another tab never overwrites an open draft, and says so', async ({ browser }) => {
  const { a, b } = await twoDashboards(browser)

  await p1(b).getByLabel('Name').fill('Draft name')
  await expect(draftMark(b)).toBeVisible()
  const bGame = await game(b).textContent()

  await pickGame(a, 'Tekken 8')
  await p1(a).getByLabel('Name').fill('Arslan Ash')
  await a.getByRole('button', { name: 'Save' }).click()
  await expect(a.getByRole('status')).toHaveText('Saved')
  // The saving tab gets no toast for its own save.
  await expect(a.getByTestId('last-saved')).toHaveAttribute('data-new', 'false')

  await expect(b.getByText('saved the scoreboard')).toBeVisible()
  await expect(b.getByTestId('last-saved')).toHaveAttribute('data-new', 'true')
  await expect(b.getByTestId('last-saved')).toContainText('Last saved by')
  await expect(p1(b).getByLabel('Name')).toHaveValue('Draft name')
  await expect(game(b)).toHaveText(bGame!)
  await expect(draftMark(b)).toBeVisible()

  // Undo returns to the latest save: A's.
  await b.getByRole('button', { name: 'Undo' }).click()
  await expect(p1(b).getByLabel('Name')).toHaveValue('Arslan Ash')
  await expect(game(b)).toHaveText(/^Tekken 8/)
  await expect(draftMark(b)).toBeHidden()
})

test('without a draft, the fields and dropdowns follow a save from another tab', async ({
  browser,
}) => {
  const { a, b } = await twoDashboards(browser)

  await pickGame(a, 'Street Fighter 6')
  await a.getByRole('combobox', { name: 'Logo' }).click()
  await a.getByRole('option', { name: 'No logo' }).click()
  await a.getByRole('combobox', { name: 'Title preset' }).click()
  await a.getByRole('option', { name: 'KRK FGC SF6 Swiss' }).click()
  await p1(a).getByLabel('Score').fill('2')
  await a.getByRole('button', { name: 'Save' }).click()
  await expect(a.getByRole('status')).toHaveText('Saved')

  await expect(game(b)).toHaveText(/^Street Fighter 6/)
  await expect(b.getByRole('combobox', { name: 'Logo' })).toHaveText(/^No logo/)
  await expect(b.getByRole('combobox', { name: 'Title preset' })).toHaveText(/^KRK FGC SF6 Swiss/)
  await expect(b.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue(
    'KRK FGC SF6 Swiss',
  )
  await expect(p1(b).getByLabel('Score')).toHaveValue('2')
  await expect(draftMark(b)).toBeHidden()
})

test('a cleared score shows the field error, with no console warnings', async ({ page }) => {
  const warnings: string[] = []
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type()))
      warnings.push(`${message.text()} ${message.location().url}`)
  })
  const slug = `e2e-${Date.now().toString(36)}`
  await createRoom(page, 'Cleared', slug)
  await expect(page).toHaveURL(`/r/${slug}/dashboard`)

  await p1(page).getByLabel('Score').fill('')
  await expect(p1(page).getByLabel('Score')).toHaveValue('')
  await page.getByRole('button', { name: 'Save' }).click()

  await expect(page.getByRole('status')).toHaveText('Not saved: fix the fields marked below.')
  await expect(p1(page).getByText('A score must be a number')).toBeVisible()
  expect(warnings).toEqual([])
})

// A save while the server restarts gets no answer at all (issue 08).
test('a save the server never answers keeps the draft and says so', async ({ page }) => {
  const slug = `e2e-no-answer-${Date.now().toString(36)}`
  await createRoom(page, 'E2E no-answer room', slug)
  await expect(page).toHaveURL(`/r/${slug}/dashboard`)

  const score = page.getByRole('group', { name: 'P1' }).getByLabel('Score')
  await score.fill('2')
  // Server actions are POSTs to the page's URL.
  const dashboardUrl = `**/r/${slug}/dashboard`
  await page.route(dashboardUrl, (route) =>
    route.request().method() === 'POST' ? route.abort() : route.continue(),
  )
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status')).toHaveText(/^Not saved/)
  await expect(score).toHaveValue('2')
  await expect(draftMark(page)).toBeVisible()

  await page.unroute(dashboardUrl)
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status')).toHaveText('Saved')
})

test('on a phone, + and − change the draft, and Save puts the scores on the overlay (D12)', async ({
  page,
  browser,
}) => {
  const slug = `e2e-steps-${Date.now().toString(36)}`
  await createRoom(page, 'E2E score buttons', slug)
  await expect(page).toHaveURL(`/r/${slug}/dashboard`)
  const overlay = await browser.newPage({ storageState: SIGNED_OUT })
  await overlay.goto(`/r/${slug}/scoreboard`)
  const p2 = page.getByRole('group', { name: 'P2' })

  await page.getByRole('button', { name: 'Take 1 from P1' }).click()
  await expect(p1(page).getByLabel('Score')).toHaveValue('0')
  await expect(draftMark(page)).toBeHidden()

  await page.getByRole('button', { name: 'Add 1 to P1' }).dblclick()
  await page.getByRole('button', { name: 'Add 1 to P2' }).dblclick()
  await page.getByRole('button', { name: 'Take 1 from P2' }).click()
  await expect(p1(page).getByLabel('Score')).toHaveValue('2')
  await expect(p2.getByLabel('Score')).toHaveValue('1')
  await expect(draftMark(page)).toBeVisible()
  await expect(overlay.getByTestId('p1-score')).toHaveText('0')

  await page.getByRole('button', { name: 'Save' }).click()
  await expect(overlay.getByTestId('p1-score')).toHaveText('2')
  await expect(overlay.getByTestId('p2-score')).toHaveText('1')
})
