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
  await page.getByRole('button', { name: 'Save' }).click()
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
