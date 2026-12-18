import { expect, type Page, test } from '@playwright/test'

import { createRoom, PHONE } from './member'

// These type into the plain form, which a phone shows (issue 06).
test.use({ viewport: PHONE })

// Digits are much narrower in DINish than in most fonts, so a width table
// measured for another font leaves a visible gap here.
const sponsored = 'Team 1111 | Kid 2011 [W1] (L) 111'
const tooLong = 'W'.repeat(64) // the longest name the dashboard accepts

async function nameStyle(page: Page, testId: string) {
  return page.getByTestId(testId).evaluate((el) => {
    const style = getComputedStyle(el)
    return {
      fontSize: parseFloat(style.fontSize),
      textOverflow: style.textOverflow,
      overflow: style.overflow,
      spills: el.scrollWidth > el.clientWidth,
      width: el.getBoundingClientRect().width,
    }
  })
}

// Long names shrink to fill their box, down to 16px, then end in an
// ellipsis. Checked before React loads, so the first paint is right, and in
// DINish, so a width table measured for other font settings fails.
test('long player names fit their boxes', async ({ browser }) => {
  const slug = `e2e-names-${Date.now().toString(36)}`

  const dashboard = await browser.newPage()
  await createRoom(dashboard, 'E2E names room', slug)
  await expect(dashboard).toHaveURL(`/r/${slug}/dashboard`)
  await dashboard.getByRole('group', { name: 'P1' }).getByLabel('Name').fill(sponsored)
  await dashboard.getByRole('group', { name: 'P2' }).getByLabel('Name').fill(tooLong)
  await dashboard.getByRole('button', { name: 'Save' }).click()
  await expect(dashboard.getByRole('status')).toHaveText('Saved')

  const overlay = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  // No JS; the font file and CSS still load.
  await overlay.route('**/_next/static/**/*.js', (route) => route.abort())
  await overlay.goto(`/r/${slug}/scoreboard`)
  await expect(overlay.getByTestId('p1-name')).toHaveText(sponsored)

  await overlay.evaluate(() => document.fonts.ready)
  const dinishLoaded = await overlay.evaluate(() =>
    [...document.fonts].some((font) => /dinish/i.test(font.family) && font.status === 'loaded'),
  )
  expect(dinishLoaded).toBe(true)

  const p1 = await nameStyle(overlay, 'p1-name')
  expect(p1.fontSize).toBeLessThan(26)
  expect(p1.fontSize).toBeGreaterThan(16)
  expect(p1.spills).toBe(false)
  // Fills the visible 340px of the box: no gap a viewer would notice.
  expect(p1.width).toBeGreaterThan(330)
  expect(p1.width).toBeLessThanOrEqual(340)

  const p2 = await nameStyle(overlay, 'p2-name')
  expect(p2.fontSize).toBe(16)
  expect(p2.overflow).toBe('hidden')
  expect(p2.textOverflow).toBe('ellipsis')
})
