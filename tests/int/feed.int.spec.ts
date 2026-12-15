import { afterEach, describe, expect, it, vi } from 'vitest'

import { GET as dashboardFeed } from '@/app/(members)/r/[slug]/dashboard/feed/route'
import { loadFeedMessage, openFeedCount, openRoomFeed } from '@/realtime/broadcast'

import { readEvents, uniqueSlug } from './helpers'

const open: (() => Promise<void>)[] = []

function openFeed(options: Partial<Parameters<typeof openRoomFeed>[0]> = {}) {
  const controller = new AbortController()
  const events = readEvents(
    openRoomFeed({
      slug: uniqueSlug(),
      audience: 'overlay',
      ip: 'test',
      signal: controller.signal,
      ...options,
    }),
  )
  open.push(async () => {
    controller.abort()
    await events.close().catch(() => {})
  })
  return events
}

afterEach(async () => {
  vi.unstubAllEnvs()
  await Promise.all(open.splice(0).map((close) => close()))
})

describe('Room feed', () => {
  it('sends a named ping on every heartbeat, so a client watchdog can see it (0015)', async () => {
    const feed = openFeed({ heartbeatMs: 50 })
    expect((await feed.next()).event).toBe('not-found')
    expect((await feed.next(1000)).event).toBe('ping')
    expect((await feed.next(1000)).event).toBe('ping')
  })

  /** Opens feeds and waits for each one's first message, so it holds its slot. */
  async function openHolding(
    count: number,
    options: (i: number) => Partial<Parameters<typeof openRoomFeed>[0]>,
  ) {
    for (let i = 0; i < count; i++) await openFeed(options(i)).next()
  }

  async function expectBusy(feed: ReturnType<typeof openFeed>) {
    // Told to come back in 30 s, then closed (0016; issue 08, Decisions).
    expect(await feed.next()).toEqual({ event: 'busy', data: {}, retry: 30_000 })
    await expect(feed.next()).rejects.toThrow('The feed closed')
  }

  it('refuses the 31st feed on a room with "busy", and doesn\'t count it (0016)', async () => {
    const slug = uniqueSlug()
    // Each from its own IP, so only the room limit applies.
    await openHolding(30, (i) => ({ slug, ip: `10.1.0.${i}` }))
    await expectBusy(openFeed({ slug, ip: '10.1.1.1' }))
    expect(openFeedCount(slug)).toBe(30)
  })

  it('counts dashboards toward the room limit', async () => {
    const slug = uniqueSlug()
    await openHolding(30, () => ({ slug, audience: 'dashboard', ip: '10.2.0.1' }))
    await expectBusy(openFeed({ slug, audience: 'dashboard', ip: '10.2.0.1' }))
  })

  it('refuses the 21st overlay feed from one IP, across rooms; dashboards still get in', async () => {
    const ip = '10.3.0.1'
    await openHolding(20, () => ({ slug: uniqueSlug(), ip }))
    await expectBusy(openFeed({ slug: uniqueSlug(), ip }))
    expect((await openFeed({ slug: uniqueSlug(), audience: 'dashboard', ip }).next()).event).toBe(
      'not-found',
    )
  })

  it("stamps every feed message with the server's build, so an overlay can tell a deploy happened", async () => {
    vi.stubEnv('NEXT_DEPLOYMENT_ID', 'sha-abc123')
    expect(await loadFeedMessage(uniqueSlug(), 'overlay')).toMatchObject({ build: 'sha-abc123' })
    vi.stubEnv('NEXT_DEPLOYMENT_ID', undefined)
    expect(await loadFeedMessage(uniqueSlug(), 'overlay')).toMatchObject({ build: null })
  })

  it("starts every normal feed with the browser's usual retry, undoing a busy feed's 30 s", async () => {
    const controller = new AbortController()
    const response = openRoomFeed({
      slug: uniqueSlug(),
      audience: 'overlay',
      ip: 'test',
      signal: controller.signal,
    })
    const reader = response.body!.getReader()
    const first = new TextDecoder().decode((await reader.read()).value)
    controller.abort()
    await reader.cancel().catch(() => {})
    expect(first.startsWith('retry: 3000\n\n')).toBe(true)
  })

  it('tells a signed-out dashboard "signed-out" with a 200, so the page can ask to sign in', async () => {
    const response = await dashboardFeed(new Request('http://localhost/r/any/dashboard/feed'), {
      params: Promise.resolve({ slug: uniqueSlug() }),
    })
    expect(response.status).toBe(200)
    const feed = readEvents(response)
    expect(await feed.next()).toEqual({ event: 'signed-out', data: {} })
    await expect(feed.next()).rejects.toThrow('The feed closed')
  })

  it('frees a slot when a feed closes', async () => {
    const ip = '10.4.0.1'
    await openHolding(19, () => ({ slug: uniqueSlug(), ip }))
    const controller = new AbortController()
    const last = readEvents(
      openRoomFeed({ slug: uniqueSlug(), audience: 'overlay', ip, signal: controller.signal }),
    )
    await last.next()
    controller.abort()
    expect((await openFeed({ slug: uniqueSlug(), ip }).next()).event).toBe('not-found')
  })
})
