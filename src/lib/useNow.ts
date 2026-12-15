'use client'

import { useSyncExternalStore } from 'react'

/**
 * Shared clocks: one per tick length, for "3 min ago" text (10 s, issue 05,
 * Decisions) and the break overlay's countdown and tips (`CLOCK_TICK_MS`). A clock's
 * interval runs only while something subscribes. The server snapshot is
 * `null`, so server HTML never holds a time that the browser would render
 * differently.
 */
type Clock = {
  now: number
  listeners: Set<() => void>
  timer?: ReturnType<typeof setInterval>
  subscribe: (listener: () => void) => () => void
}

const clocks = new Map<number, Clock>()

function clockFor(tickMs: number): Clock {
  const existing = clocks.get(tickMs)
  if (existing) return existing
  const clock: Clock = {
    now: Date.now(),
    listeners: new Set(),
    subscribe(listener) {
      clock.listeners.add(listener)
      clock.now = Date.now()
      clock.timer ??= setInterval(() => {
        clock.now = Date.now()
        clock.listeners.forEach((notify) => notify())
      }, tickMs)
      return () => {
        clock.listeners.delete(listener)
        if (clock.listeners.size === 0) {
          clearInterval(clock.timer)
          clock.timer = undefined
        }
      }
    },
  }
  clocks.set(tickMs, clock)
  return clock
}

export function useNow(tickMs = 10_000): number | null {
  const clock = clockFor(tickMs)
  return useSyncExternalStore(
    clock.subscribe,
    () => clock.now,
    () => null,
  )
}
