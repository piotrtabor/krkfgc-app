// cspell:ignore Warboss Dakka
import { expect, type Page, test } from '@playwright/test'

const sponsored = 'Odyssey of Combat | WarbossDakkaRush (L)'
const tooLong = 'W'.repeat(64) // the longest name the dashboard accepts

async function nameStyle(page: Page, testId: string) {
  return page.getByTestId(testId).evaluate((el) => {
    const style = getComputedStyle(el)
    return {
      fontSize: parseFloat(style.fontSize),
      textOverflow: style.textOverflow,
      overflow: style.overflow,
      spills: el.scrollWidth > el.clientWidth,
    }
  })
}

// Long names shrink to fit their box, down to 16px, then end in an
// ellipsis. Checked before React loads, so the first paint is right.
test('long player names fit their boxes', async ({ browser }) => {
  const slug = `e2e-names-${Date.now().toString(36)}`

  const dashboard = await browser.newPage()
  await dashboard.goto('/rooms')
  await dashboard.getByLabel('Name').fill('E2E names room')
  await dashboard.getByLabel(/^Slug/).fill(slug)
  await dashboard.getByRole('button', { name: 'Create room' }).click()
  await expect(dashboard).toHaveURL(`/r/${slug}/dashboard`)
  await dashboard.getByRole('group', { name: 'P1' }).getByLabel('Name').fill(sponsored)
  await dashboard.getByRole('group', { name: 'P2' }).getByLabel('Name').fill(tooLong)
  await dashboard.getByRole('button', { name: 'Save' }).click()
  await expect(dashboard.getByRole('status')).toHaveText('Saved')

  const overlay = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  await overlay.route('**/_next/static/**', (route) => route.abort())
  await overlay.goto(`/r/${slug}/scoreboard`)
  await expect(overlay.getByTestId('p1-name')).toHaveText(sponsored)

  const p1 = await nameStyle(overlay, 'p1-name')
  expect(p1.fontSize).toBeLessThan(26)
  expect(p1.fontSize).toBeGreaterThan(16)
  expect(p1.spills).toBe(false)

  const p2 = await nameStyle(overlay, 'p2-name')
  expect(p2.fontSize).toBe(16)
  expect(p2.overflow).toBe('hidden')
  expect(p2.textOverflow).toBe('ellipsis')
})
