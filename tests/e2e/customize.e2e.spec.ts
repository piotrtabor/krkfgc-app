import { expect, type Page, test } from '@playwright/test'

import { grayPng } from '../../src/seed/grayPng'
import { createRoom, SIGNED_OUT } from './member'

async function customizeNewRoom(page: Page, name: string) {
  const slug = `e2e-${Date.now().toString(36)}`
  await createRoom(page, name, slug)
  await expect(page).toHaveURL(`/r/${slug}/dashboard`)
  await page.goto(`/rooms/${slug}/customize`)
  return slug
}

async function pick(page: Page, combobox: string, option: string) {
  await page.getByRole('combobox', { name: combobox }).click()
  await page.getByRole('option', { name: option }).click()
}

/** A marquee image of the given height, uploaded with the page's session. */
async function uploadMarquee(page: Page, height: number) {
  const name = `e2e marquee ${height} ${Date.now().toString(36)}`
  const response = await page.request.post('/api/marquee-images', {
    multipart: {
      file: {
        name: `${name}.png`,
        mimeType: 'image/png',
        buffer: Buffer.from(grayPng(64, height)),
      },
      _payload: JSON.stringify({ name }),
    },
  })
  expect(response.status()).toBe(201)
  return name
}

const save = async (page: Page) => {
  await page.getByRole('button', { name: 'Save', exact: true }).click()
}

test('a saved gradient changes an open break overlay; a color with CSS is refused (C3, C4)', async ({
  browser,
  page,
}) => {
  const slug = await customizeNewRoom(page, 'E2E customize')
  const overlay = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    storageState: SIGNED_OUT,
  })
  await overlay.goto(`/r/${slug}/break`)
  const gradient = overlay.getByTestId('break-gradient')
  await expect(gradient).toBeVisible()
  const before = await gradient.evaluate((el) => getComputedStyle(el).backgroundImage)

  // A room made before customization has no marquee image, and a save needs one.
  await pick(page, 'Add a marquee image', '1')
  const top = page.getByLabel('Break gradient (top)', { exact: true })
  await top.fill('red; background:url(x)')
  await save(page)
  await expect(page.getByText('Use a hex color like #1e75bb')).toBeVisible()
  await expect(gradient).toHaveCSS('background-image', before)

  await top.fill('#123456')
  await save(page)
  await expect(page.getByRole('status')).toHaveText('Saved')
  await expect(gradient).toHaveCSS('background-image', /rgb\(18, 52, 86\)/)
  await expect(page.getByText('DRAFT!')).toBeHidden()
  await overlay.close()
})

test('a marquee image shorter than the room shows a warning here and a badge on /rooms (C7, R3)', async ({
  page,
}) => {
  const short = await uploadMarquee(page, 720)
  const slug = await customizeNewRoom(page, 'E2E soft marquee')

  await pick(page, 'Add a marquee image', short)
  await expect(page.getByTestId('marquee-warning')).toContainText(`${short} (720px)`)
  await save(page)
  await expect(page.getByRole('status')).toHaveText('Saved')

  await page.goto(`/rooms?q=${slug}`)
  const row = page.getByRole('row', { name: /E2E soft marquee/ })
  await expect(row.getByTestId('marquee-badge')).toBeVisible()

  // At 720p the same image is tall enough.
  await page.goto(`/rooms/${slug}/customize`)
  await pick(page, 'Resolution (the OBS browser source size)', '1280×720')
  await expect(page.getByTestId('marquee-warning')).toBeHidden()
})

test('a × clears a box image pick, so the image can be deleted in /admin (issue 10, Decisions)', async ({
  page,
}) => {
  await customizeNewRoom(page, 'E2E box images')
  const p1 = page.getByRole('combobox', { name: 'P1 box image' })
  const clear = page.getByRole('button', { name: 'Clear P1 box image' })

  await pick(page, 'P1 box image', 'p1')
  await expect(p1).toHaveText(/p1/)
  await clear.click()
  await expect(p1).toHaveText(/None/)
  await expect(clear).toBeDisabled()
})

test('Save as theme makes a theme another room loads into its draft (C5, C6)', async ({ page }) => {
  const theme = `e2e-theme-${Date.now().toString(36)}`
  // Opened before the theme exists, so its theme list lacks it.
  const target = await page.context().newPage()
  await customizeNewRoom(target, 'E2E theme target')
  // A room made before customization has no marquee image, so it's no theme yet.
  await target.getByRole('button', { name: 'Save as theme' }).click()
  await target.getByRole('dialog').getByLabel('Theme name').fill(theme)
  await target.getByRole('dialog').getByRole('button', { name: 'Save as theme' }).click()
  await expect(target.getByRole('dialog')).toContainText('Pick at least one marquee image')
  await target.keyboard.press('Escape')
  await pick(target, 'Add a marquee image', '1')
  await save(target)
  await expect(target.getByRole('status')).toHaveText('Saved')

  await customizeNewRoom(page, 'E2E theme source')
  await pick(page, 'Add a marquee image', '1')
  await page.getByLabel('Text', { exact: true }).fill('#abcdef')
  // The theme is the last save, what's on stream (issue 11, Decisions).
  await expect(page.getByRole('button', { name: 'Save as theme' })).toBeDisabled()
  await save(page)
  await expect(page.getByRole('status')).toHaveText('Saved')
  await page.getByRole('button', { name: 'Save as theme' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Theme name').fill(theme)
  await dialog.getByRole('button', { name: 'Save as theme' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByTestId('based-on')).toHaveText(`Based on ${theme}`)

  // The name was taken after the target page loaded: the answer offers to overwrite.
  await target.getByRole('button', { name: 'Save as theme' }).click()
  await target.getByRole('dialog').getByLabel('Theme name').fill(theme)
  await target.getByRole('dialog').getByRole('button', { name: 'Save as theme' }).click()
  await expect(
    target.getByRole('dialog').getByRole('button', { name: `Overwrite ${theme}` }),
  ).toBeVisible()
  await target.keyboard.press('Escape')

  await pick(target, 'Theme to load', theme)
  await target.getByRole('button', { name: 'Load', exact: true }).click()
  await expect(target.getByText('DRAFT!')).toBeVisible()
  await expect(target.getByLabel('Text', { exact: true })).toHaveValue('#abcdef')
  await save(target)
  await expect(target.getByRole('status')).toHaveText('Saved')
  await expect(target.getByTestId('based-on')).toHaveText(`Based on ${theme}`)
  await target.close()

  // Keeps the dev database's theme list short.
  const found = await page.request.get(`/api/themes?where[name][equals]=${theme}&depth=0`)
  const id = (await found.json()).docs[0].id
  expect((await page.request.delete(`/api/themes/${id}`)).status()).toBe(200)
})
