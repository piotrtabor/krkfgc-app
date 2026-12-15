import { afterEach, describe, expect, it } from 'vitest'

import { openRoomFeed } from '@/realtime/broadcast'

import { readEvents, uniqueSlug } from './helpers'

const open: (() => Promise<void>)[] = []

function openFeed(options: Partial<Parameters<typeof openRoomFeed>[0]> = {}) {
  const controller = new AbortController()
  const events = readEvents(
    openRoomFeed({
      slug: uniqueSlug(),
      audience: 'overlay',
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
  await Promise.all(open.splice(0).map((close) => close()))
})

describe('Room feed', () => {
  it('sends a named ping on every heartbeat, so a client watchdog can see it (0015)', async () => {
    const feed = openFeed({ heartbeatMs: 50 })
    expect((await feed.next()).event).toBe('not-found')
    expect((await feed.next(1000)).event).toBe('ping')
    expect((await feed.next(1000)).event).toBe('ping')
  })
})
