import { expect, test } from '@playwright/test'

import { SIGNED_OUT } from './member'

// Members use both a phone and a laptop (PRD "Member", U3).
for (const width of [375, 1280]) {
  test(`members' pages fit ${width}px and carry the footer links`, async ({
    browser,
    page: member,
  }) => {
    const signedOut = await browser.newPage({ storageState: SIGNED_OUT })
    // /login sends a signed-in member on, so it's checked signed out.
    for (const [path, page] of [
      ['/rooms', member],
      ['/login', signedOut],
    ] as const) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(path)
      await expect(page).toHaveURL(path)
      const footer = page.getByRole('contentinfo')
      await expect(footer.getByRole('link', { name: 'krkfgc.pl', exact: true })).toHaveAttribute(
        'href',
        'https://krkfgc.pl',
      )
      await expect(footer.getByRole('link', { name: 'lll@krkfgc.pl' })).toHaveAttribute(
        'href',
        'mailto:lll@krkfgc.pl',
      )
      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      )
      expect(overflows, `${path} scrolls sideways`).toBe(false)
      if (path === '/rooms') {
        // The table scrolls inside its own box, so check the row's actions directly.
        const firstRoom = page.getByRole('row').nth(1)
        await expect(firstRoom.getByRole('link', { name: 'Dashboard' })).toBeInViewport()
        await expect(firstRoom.getByRole('link', { name: 'Preview overlay' })).toBeInViewport()
      }
    }
  })
}

// A first visit follows the system theme (issue 16).
for (const colorScheme of ['dark', 'light'] as const) {
  test(`a ${colorScheme} system gets the ${colorScheme} theme`, async ({ browser }) => {
    const context = await browser.newContext({ colorScheme, storageState: SIGNED_OUT })
    const page = await context.newPage()
    await page.goto('/login')
    await expect(page.locator('html')).toHaveClass(
      colorScheme === 'dark' ? /\bdark\b/ : /^(?!.*\bdark\b)/,
    )
    await context.close()
  })
}

// Overlays keep a transparent page with none of the members' CSS (U4, 0018).
test('an overlay loads none of the members pages CSS', async ({ browser }) => {
  const context = await browser.newContext({ storageState: SIGNED_OUT })
  const page = await context.newPage()
  await page.goto('/r/no-such-room-yet/scoreboard')
  const look = await page.evaluate(() => ({
    background: getComputedStyle(document.body).backgroundColor,
    // shadcn's theme sets this variable on :root.
    themeVariable: getComputedStyle(document.documentElement).getPropertyValue('--background'),
  }))
  expect(look).toEqual({ background: 'rgba(0, 0, 0, 0)', themeVariable: '' })
  await context.close()
})
