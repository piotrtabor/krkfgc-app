import type { Page } from '@playwright/test'

/** Where the signed-in session is saved for the tests that reuse it. */
export const MEMBER_SESSION = 'playwright/.auth/member.json'

/** A browser with no session, like OBS or a signed-out visitor. */
export const SIGNED_OUT = { cookies: [], origins: [] }

/** The account `pnpm seed` creates from these variables. */
export function memberCredentials() {
  const email = process.env.E2E_MEMBER_EMAIL
  const password = process.env.E2E_MEMBER_PASSWORD
  if (!email || !password) {
    throw new Error('Set E2E_MEMBER_EMAIL and E2E_MEMBER_PASSWORD (see .env.example), then pnpm seed')
  }
  return { email, password }
}

/** Fills in and sends the /login form the page is on. */
export async function signIn(page: Page, password = memberCredentials().password) {
  await page.getByLabel('Email').fill(memberCredentials().email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}
