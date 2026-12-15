import { type Browser, expect, type Page, test } from '@playwright/test'

import { createRoom, SIGNED_OUT } from './member'

async function roomWithBreakTab(browser: Browser, name: string) {
  const slug = `e2e-${Date.now().toString(36)}`
  const dashboard = await browser.newPage()
  await createRoom(dashboard, name, slug)
  await expect(dashboard).toHaveURL(`/r/${slug}/dashboard`)
  await dashboard.getByRole('tab', { name: 'Break' }).click()
  return { slug, dashboard }
}

async function openBreakOverlay(
  browser: Browser,
  slug: string,
  setUp?: (page: Page) => Promise<void>,
) {
  // Signed out, like OBS: overlays are public (0002).
  const overlay = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    storageState: SIGNED_OUT,
  })
  await setUp?.(overlay)
  await overlay.goto(`/r/${slug}/break`)
  return overlay
}

async function pickMessageType(page: Page, name: 'Default' | 'Custom' | 'Timer') {
  await page.getByRole('combobox', { name: 'Message' }).click()
  await page.getByRole('option', { name }).click()
}

/**
 * A timer target `minutes` from now, on a whole minute, as HH:MM in Warsaw
 * and whether that is tomorrow there. Warsaw is a whole number of hours
 * from UTC, so its whole minutes are UTC's.
 */
function timerIn(minutes: number) {
  const now = Date.now()
  const at = Math.floor((now + minutes * 60_000) / 60_000) * 60_000
  const warsaw = (time: number, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', ...options }).format(time)
  return {
    at,
    hhmm: warsaw(at, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
    tomorrow: warsaw(at, { dateStyle: 'short' }) !== warsaw(now, { dateStyle: 'short' }),
  }
}

const seconds = (countdown: string) => {
  const [h, m, s] = countdown.split(':').map(Number)
  return h * 3600 + m * 60 + s
}

test('a break save appears on the break overlay, with the tips', async ({ browser }) => {
  const { slug, dashboard } = await roomWithBreakTab(browser, 'E2E break')
  const overlay = await openBreakOverlay(browser, slug)
  await expect(overlay.getByTestId('break-message')).toHaveText('Zaraz wracamy!')
  await expect(overlay.getByText('Czy wiesz, że...')).toBeVisible()

  await pickMessageType(dashboard, 'Custom')
  await dashboard.getByLabel('Line above').fill('Next up')
  await dashboard.getByLabel('Text').fill('Top 8')
  await dashboard.getByRole('button', { name: 'Save' }).click()
  await expect(dashboard.getByRole('status')).toHaveText('Saved')

  await expect(overlay.getByTestId('break-message')).toHaveText('Top 8')
  await expect(overlay.getByText('Next up')).toBeVisible()
})

test("a timer counts down on the server's clock when the overlay PC's clock is a minute off", async ({
  browser,
}) => {
  const { slug, dashboard } = await roomWithBreakTab(browser, 'E2E timer')
  // This PC runs a minute slow; without the correction it would show a
  // minute more than is left.
  const overlay = await openBreakOverlay(browser, slug, async (page) => {
    await page.clock.install({ time: Date.now() - 60_000 })
    await page.clock.resume()
  })
  await expect(overlay.getByTestId('break-message')).toHaveText('Zaraz wracamy!')

  const timer = timerIn(30)
  await pickMessageType(dashboard, 'Timer')
  await dashboard.getByLabel('Counts down to (Warsaw time)').fill(timer.hhmm)
  if (timer.tomorrow) await dashboard.getByRole('checkbox', { name: 'Tomorrow' }).check()
  await dashboard.getByRole('button', { name: 'Save' }).click()
  await expect(dashboard.getByRole('status')).toHaveText('Saved')

  await expect(overlay.getByText('Stream rozpocznie się za')).toBeVisible()
  const shown = seconds((await overlay.getByTestId('break-message').textContent())!)
  // What is really left, on this machine's clock, which the server shares.
  const left = (timer.at - Date.now()) / 1000
  expect(Math.abs(shown - left)).toBeLessThanOrEqual(2)
})

test('an overlay opened on a timer counts on the server clock before its feed connects', async ({
  browser,
}) => {
  const { slug, dashboard } = await roomWithBreakTab(browser, 'E2E early')
  const timer = timerIn(30)
  await pickMessageType(dashboard, 'Timer')
  await dashboard.getByLabel('Counts down to (Warsaw time)').fill(timer.hhmm)
  if (timer.tomorrow) await dashboard.getByRole('checkbox', { name: 'Tomorrow' }).check()
  await dashboard.getByRole('button', { name: 'Save' }).click()
  await expect(dashboard.getByRole('status')).toHaveText('Saved')

  // A minute slow, and the feed never answers: only the page's own render
  // tells the overlay the server's time.
  const overlay = await openBreakOverlay(browser, slug, async (page) => {
    await page.clock.install({ time: Date.now() - 60_000 })
    await page.clock.resume()
    await page.route(`**/r/${slug}/feed`, (route) => route.abort())
  })
  await expect(overlay.getByText('Stream rozpocznie się za')).toBeVisible()
  // Past hydration: the browser's clock has ticked at least once.
  await overlay.waitForTimeout(1500)
  const shown = seconds((await overlay.getByTestId('break-message').textContent())!)
  const left = (timer.at - Date.now()) / 1000
  expect(Math.abs(shown - left)).toBeLessThanOrEqual(3)
})

test('a timer time that has passed is refused with what to do', async ({ browser }) => {
  const { dashboard } = await roomWithBreakTab(browser, 'E2E late')
  await pickMessageType(dashboard, 'Timer')
  // Midnight today in Warsaw is never in the future.
  await dashboard.getByLabel('Counts down to (Warsaw time)').fill('00:00')
  await dashboard.getByRole('checkbox', { name: 'Tomorrow' }).uncheck()
  await dashboard.getByRole('button', { name: 'Save' }).click()
  await expect(
    dashboard.getByText('0:00 has passed. Tick "tomorrow" for 0:00 tomorrow.'),
  ).toBeVisible()
})
