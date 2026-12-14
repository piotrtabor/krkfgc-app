import { describe, expect, it } from 'vitest'
import { replaceEqualDeep } from './replaceEqualDeep'

const snapshot = () => ({
  slug: 'station-1',
  scoreboard: { p1Score: 0, p2Score: 0, game: { name: 'Tekken 8', hudLayout: { playersTop: 14 } } },
  break: { tips: ['one', 'two'], marquee: [{ url: '/a.png', width: 1400 }], showTips: true },
  timerTarget: null as string | null,
})

describe('replaceEqualDeep', () => {
  it('returns the previous value when the next one is deep-equal', () => {
    const previous = snapshot()
    expect(replaceEqualDeep(previous, snapshot())).toBe(previous)
  })

  it('keeps unchanged parts and replaces the changed ones and their parents', () => {
    const previous = snapshot()
    const next = snapshot()
    next.scoreboard.p1Score = 1

    const result = replaceEqualDeep(previous, next)

    expect(result).toEqual(next)
    expect(result).not.toBe(previous)
    expect(result.scoreboard).not.toBe(previous.scoreboard)
    expect(result.scoreboard.game).toBe(previous.scoreboard.game)
    expect(result.break).toBe(previous.break)
  })

  it('treats a changed array item as a new array, keeping the equal items', () => {
    const previous = snapshot()
    const next = snapshot()
    next.break.tips[1] = 'three'

    const result = replaceEqualDeep(previous, next)

    expect(result.break.tips).toEqual(['one', 'three'])
    expect(result.break.tips).not.toBe(previous.break.tips)
    expect(result.break.marquee).toBe(previous.break.marquee)
  })

  it('sees a shorter array, an added key and a removed key as changes', () => {
    const previous = snapshot()
    const shorter = snapshot()
    shorter.break.tips.pop()
    expect(replaceEqualDeep(previous, shorter).break.tips).toEqual(['one'])

    const added = { ...snapshot(), extra: 1 }
    expect(replaceEqualDeep(previous, added)).toEqual(added)

    const { slug: _slug, ...removed } = snapshot()
    expect(replaceEqualDeep(previous, removed)).toEqual(removed)
  })

  it('takes the next value when the type changes', () => {
    const previous = snapshot()
    const next = { ...snapshot(), timerTarget: '2026-12-14T17:00:00.000Z' }
    expect(replaceEqualDeep(previous, next).timerTarget).toBe('2026-12-14T17:00:00.000Z')
    expect(replaceEqualDeep({ a: [1] } as object, { a: { 0: 1 } })).toEqual({ a: { 0: 1 } })
  })

  it('returns the next value when there is no previous one', () => {
    const next = snapshot()
    expect(replaceEqualDeep(null, next)).toBe(next)
  })
})
