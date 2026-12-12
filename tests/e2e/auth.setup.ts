import { expect, test as setup } from '@playwright/test'

import { MEMBER_SESSION, signIn } from './member'

// Signs in once through the real /login page; the other tests reuse the
// session (Playwright's `storageState`).
setup('sign in as the e2e member', async ({ page }) => {
  await page.goto('/rooms')
  await expect(page).toHaveURL(`/login?next=${encodeURIComponent('/rooms')}`)
  await signIn(page)
  await expect(page).toHaveURL('/rooms')
  await page.context().storageState({ path: MEMBER_SESSION })
})
