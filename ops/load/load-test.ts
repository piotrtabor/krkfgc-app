/**
 * The load test (X3, issue 14): 10 rooms, each with 29 overlay feeds and one
 * dashboard (30 feeds, the room limit), every room saving every 15 s,
 * staggered, for 15 minutes. It measures the time from each Save click to
 * its arrival on every overlay feed, on this machine's clock. How to run it:
 * docs/ops/load-test.md.
 *
 *   pnpm load:test
 *
 * Reads from .env: LOAD_MEMBER_EMAIL, LOAD_MEMBER_PASSWORD, and optionally
 * LOAD_BASE_URL (default https://test.krkfgc.pl) and LOAD_MINUTES (default 15).
 */
import { setTimeout as wait } from 'node:timers/promises'

import { type Browser, chromium, type Page } from '@playwright/test'

import { Deliveries } from './deliveries'
import { SseParser } from './sse'
import { summarize } from './stats'

try {
  process.loadEnvFile()
} catch {
  // No .env: the variables come from the shell.
}

const ROOMS = 10
const OVERLAYS_PER_ROOM = 29
const SAVE_EVERY_MS = 15_000
const RAMP_MS = 30_000
/** Like EventSource after a dropped feed (the server's `retry: 3000`). */
const RECONNECT_MS = 3_000
/** A save not seen on a feed by then counts as missed there. */
const DELIVERY_TIMEOUT_MS = 10_000

const base = (process.env.LOAD_BASE_URL || 'https://test.krkfgc.pl').replace(/\/$/, '')
const minutes = Number(process.env.LOAD_MINUTES) || 15
const email = process.env.LOAD_MEMBER_EMAIL
const password = process.env.LOAD_MEMBER_PASSWORD
if (!email || !password) {
  console.error('Set LOAD_MEMBER_EMAIL and LOAD_MEMBER_PASSWORD in .env (docs/ops/load-test.md).')
  process.exit(1)
}

const slugs = Array.from({ length: ROOMS }, (_, i) => `load-${String(i + 1).padStart(2, '0')}`)
/** Saving stops first, so the last saves can still arrive on open feeds. */
const stopSaving = new AbortController()
const stopFeeds = new AbortController()

/** Waits, or ends early when `signal` aborts. */
const sleep = (ms: number, signal: AbortSignal) =>
  wait(Math.max(0, ms), undefined, { signal }).catch(() => {})

// --- What the run counts -----------------------------------------------------

const feeds = { open: 0, connects: 0, drops: 0, errors: 0, busy: 0, dashboardDrops: 0 }
const saves = { ok: 0, failed: 0, saveMs: [] as number[], failures: new Map<string, number>() }
const deliveries = new Deliveries(DELIVERY_TIMEOUT_MS)
/** Latencies since the last per-minute report. */
let latencyMinute: number[] = []
/** The overlay feeds open now, by room: a save is expected on these. */
const openFeeds = new Map(slugs.map((slug) => [slug, new Set<number>()]))
let nextFeedId = 0

const countFailure = (text: string) => {
  saves.failed++
  saves.failures.set(text, (saves.failures.get(text) ?? 0) + 1)
}

// --- Overlay feeds -------------------------------------------------------------

/** One overlay feed, reconnecting after a drop as EventSource would. */
async function overlayFeed(slug: string) {
  while (!stopFeeds.signal.aborted) {
    const id = nextFeedId++
    let connected = false
    try {
      const res = await fetch(`${base}/r/${slug}/feed`, { signal: stopFeeds.signal })
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
      connected = true
      feeds.connects++
      feeds.open++
      const parser = new SseParser()
      let busy = false
      // The first snapshot is the room as it is, not a save arriving.
      let first = true
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
      for (let read = await reader.read(); !read.done; read = await reader.read()) {
        for (const { event, data } of parser.push(read.value)) {
          if (event === 'busy') {
            feeds.busy++
            busy = true
          } else if (event === 'snapshot') {
            if (first) openFeeds.get(slug)!.add(id)
            else {
              const score = (data as { snapshot: { scoreboard: { p1Score: number } } }).snapshot
                .scoreboard.p1Score
              const ms = deliveries.arrived(id, slug, score, Date.now())
              if (ms !== null) latencyMinute.push(ms)
            }
            first = false
          }
        }
      }
      // The server ended the feed: a busy answer ends at once, anything else is a drop.
      if (!stopFeeds.signal.aborted && !busy) feeds.drops++
    } catch (error) {
      if (stopFeeds.signal.aborted) break
      if (connected) feeds.drops++
      else {
        feeds.errors++
        console.error(`Feed ${slug}: ${(error as Error).message}`)
      }
    } finally {
      openFeeds.get(slug)!.delete(id)
      if (connected) feeds.open--
    }
    await sleep(RECONNECT_MS, stopFeeds.signal)
  }
}

// --- Dashboards ----------------------------------------------------------------

/** Clicks until the action happens: a click before React hydrates does nothing. */
async function untilVisible(click: () => Promise<void>, shown: () => Promise<boolean>) {
  for (let i = 0; i < 20; i++) {
    await click()
    await wait(500)
    if (await shown()) return
  }
  throw new Error('The page never reacted')
}

async function signIn(page: Page) {
  await page.goto(`${base}/login`)
  await page.getByLabel('Email').fill(email!)
  await page.getByLabel('Password').fill(password!)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 30_000 })
}

/** Opens the room's dashboard, creating the room first if it doesn't exist. */
async function openDashboard(page: Page, slug: string) {
  const res = await page.goto(`${base}/r/${slug}/dashboard`)
  if (res?.status() === 404) {
    await page.goto(`${base}/rooms`)
    const dialog = page.getByRole('dialog')
    await untilVisible(
      () => page.getByRole('button', { name: 'New room' }).click(),
      () => dialog.isVisible(),
    )
    await dialog.getByLabel('Name').fill(`Load test ${slug.slice(-2)}`)
    await dialog.getByLabel(/^Slug/).fill(slug)
    await dialog.getByRole('button', { name: 'Create room' }).click()
    await page.waitForURL(`**/r/${slug}/dashboard`, { timeout: 30_000 })
    console.log(`Created ${slug}`)
  }
  // The dashboard's own feed, the room's 30th: it ending before the run stops is a drop.
  const ended = (request: { url(): string }) => {
    if (
      new URL(request.url()).pathname === `/r/${slug}/dashboard/feed` &&
      !stopFeeds.signal.aborted
    )
      feeds.dashboardDrops++
  }
  page.on('requestfinished', ended)
  page.on('requestfailed', ended)
}

/** Saves the room every 15 s, a new P1 score each time, until saving stops. */
async function saveLoop(page: Page, slug: string, offsetMs: number) {
  const score = page.getByRole('group', { name: 'P1' }).getByLabel('Score')
  const save = page.getByRole('button', { name: 'Save', exact: true })
  let n = Number(await score.inputValue()) || 0
  await sleep(offsetMs, stopSaving.signal)
  while (!stopSaving.signal.aborted) {
    const next = Date.now() + SAVE_EVERY_MS
    n = (n + 1) % 1000 // scores are 0–999
    await score.fill(String(n))
    const clickedAt = Date.now()
    deliveries.sent(slug, n, clickedAt, openFeeds.get(slug)!)
    await save.click()
    const status = page.getByRole('status')
    try {
      // Save is disabled until the server answers. The status alone can't say
      // so: it still shows the previous save's "Saved" until then.
      await save.and(page.locator(':enabled')).waitFor({ timeout: 10_000 })
      const text = (await status.textContent()) ?? ''
      if (text.startsWith('Saved')) {
        saves.ok++
        saves.saveMs.push(Date.now() - clickedAt)
      } else {
        countFailure(text)
        deliveries.cancel(slug, n)
      }
    } catch {
      countFailure('no answer in 10 s')
      deliveries.cancel(slug, n)
    }
    await sleep(next - Date.now(), stopSaving.signal)
  }
}

// --- The run ---------------------------------------------------------------------

const fmt = (s: ReturnType<typeof summarize>) =>
  s.count ? `p50 ${s.p50} ms, p95 ${s.p95} ms, max ${s.max} ms (${s.count})` : 'none'

function report(label: string) {
  deliveries.settle(Date.now())
  const line = [
    `[${label}]`,
    `feeds open ${feeds.open}/${ROOMS * OVERLAYS_PER_ROOM}`,
    `drops ${feeds.drops} (+${feeds.dashboardDrops} dashboard), errors ${feeds.errors}, busy ${feeds.busy}`,
    `saves ${saves.ok} ok, ${saves.failed} failed`,
    `click to feed ${fmt(summarize(latencyMinute))}`,
    `missed ${deliveries.missed}`,
  ]
  console.log(line.join(' | '))
  latencyMinute = []
}

async function main() {
  console.log(
    `Load test against ${base}: ${ROOMS} rooms × ${OVERLAYS_PER_ROOM} overlay feeds + 1 dashboard, ${minutes} min`,
  )
  let browser: Browser | undefined
  const feedRuns: Promise<void>[] = []
  try {
    browser = await chromium.launch()
    // A phone's window: the scoreboard tab is the plain form there (tests/e2e/member.ts).
    const context = await browser.newContext({
      viewport: { width: 400, height: 900 },
      // The local production stack's Caddy signs its own certificate (AGENTS.md, Tests).
      ignoreHTTPSErrors: new URL(base).hostname === 'localhost',
    })
    const first = await context.newPage()
    await signIn(first)
    const pages = [first, ...(await Promise.all(slugs.slice(1).map(() => context.newPage())))]
    for (const [i, slug] of slugs.entries()) await openDashboard(pages[i], slug)
    console.log('Dashboards open; opening overlay feeds over 30 s')

    const total = ROOMS * OVERLAYS_PER_ROOM
    for (let k = 0; k < total; k++) {
      feedRuns.push(overlayFeed(slugs[k % ROOMS]))
      await wait(RAMP_MS / total)
    }
    await wait(5_000)
    report('ramp done')

    const started = Date.now()
    const loops = slugs.map((slug, i) => saveLoop(pages[i], slug, (i * SAVE_EVERY_MS) / ROOMS))
    const ticker = setInterval(() => {
      report(`${Math.round((Date.now() - started) / 60_000)} min`)
    }, 60_000)
    await wait(minutes * 60_000)
    clearInterval(ticker)
    stopSaving.abort()
    await Promise.allSettled(loops)
    // The last saves' deliveries, on feeds that are still open.
    await wait(DELIVERY_TIMEOUT_MS)
    deliveries.settle(Date.now())
  } finally {
    stopSaving.abort()
    stopFeeds.abort()
    await Promise.allSettled(feedRuns)
    await browser?.close()
  }

  console.log('\n--- Result ---')
  console.log(
    `Feeds: ${feeds.connects} connections for ${ROOMS * OVERLAYS_PER_ROOM} overlay feeds; ${feeds.drops} dropped, ${feeds.errors} failed to connect, ${feeds.busy} busy; ${feeds.dashboardDrops} dashboard feeds dropped`,
  )
  console.log(
    `Saves: ${saves.ok} ok, ${saves.failed} failed; save round trip ${fmt(summarize(saves.saveMs))}`,
  )
  for (const [text, count] of saves.failures) console.log(`  ${count}× ${text}`)
  console.log(
    `Save click to overlay feed: ${fmt(summarize(deliveries.latencies))}; ${deliveries.missed} deliveries missed`,
  )
  const passed =
    feeds.drops === 0 &&
    feeds.dashboardDrops === 0 &&
    feeds.errors === 0 &&
    feeds.busy === 0 &&
    deliveries.missed === 0 &&
    saves.failed === 0
  console.log(
    passed ? 'No dropped feeds, no missed updates.' : 'Something dropped or failed: see above.',
  )
  process.exitCode = passed ? 0 : 1
}

await main()
