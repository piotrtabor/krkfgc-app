import { expect, type Page } from '@playwright/test'

/** Where the signed-in session is saved for the tests that reuse it. */
export const MEMBER_SESSION = 'playwright/.auth/member.json'

/**
 * A phone's window: the scoreboard tab is the plain form there. Wider than
 * 1024 px it is the preview (D2), so tests that type into the plain form
 * set this.
 */
export const PHONE = { width: 400, height: 900 }

/** A browser with no session, like OBS or a signed-out visitor. */
export const SIGNED_OUT = { cookies: [], origins: [] }

/** The account `pnpm seed` creates from these variables. */
export function memberCredentials() {
  const email = process.env.E2E_MEMBER_EMAIL
  const password = process.env.E2E_MEMBER_PASSWORD
  if (!email || !password) {
    throw new Error(
      'Set E2E_MEMBER_EMAIL and E2E_MEMBER_PASSWORD (see .env.example), then pnpm seed',
    )
  }
  return { email, password }
}

/** The admin `pnpm seed` creates, for what only an admin can do. */
export function adminCredentials() {
  const email = process.env.E2E_ADMIN_EMAIL
  const password = process.env.E2E_ADMIN_PASSWORD
  if (!email || !password) {
    throw new Error('Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD (see .env.example), then pnpm seed')
  }
  return { email, password }
}

/** Fills in and sends the /login form the page is on, as the e2e member. */
export async function signIn(page: Page, password = memberCredentials().password) {
  await signInAs(page, { email: memberCredentials().email, password })
}

export async function signInAs(page: Page, credentials: { email: string; password: string }) {
  await page.getByLabel('Email').fill(credentials.email)
  await page.getByLabel('Password').fill(credentials.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

/** Creates a room from /rooms through the "New room" dialog, from the default theme unless one is given. */
export async function createRoom(page: Page, name: string, slug: string, theme?: string) {
  await page.goto('/rooms')
  const dialog = page.getByRole('dialog')
  // A click before React has hydrated the page does nothing (the dev server
  // may still be compiling it), so click until the dialog opens.
  await expect(async () => {
    await page.getByRole('button', { name: 'New room' }).click()
    await expect(dialog).toBeVisible({ timeout: 1_000 })
  }).toPass()
  await dialog.getByLabel('Name').fill(name)
  await dialog.getByLabel(/^Slug/).fill(slug)
  if (theme) {
    await dialog.getByRole('combobox', { name: 'Starting theme' }).click()
    await page.getByRole('option', { name: theme }).click()
  }
  await dialog.getByRole('button', { name: 'Create room' }).click()
}

/**
 * The tab's DRAFT! mark. The desktop preview has one too, hidden on a phone,
 * and Playwright counts hidden elements, so only the one shown counts.
 */
export const draftMark = (page: Page) => page.getByText('DRAFT!').filter({ visible: true })

/** The scoreboard tab's game dropdown. */
export const game = (page: Page) => page.getByRole('combobox', { name: 'Game' })

export async function pickGame(page: Page, name: string) {
  await game(page).click()
  await page.getByRole('option', { name }).click()
  await expect(game(page)).toHaveText(new RegExp(`^${name}`))
}
