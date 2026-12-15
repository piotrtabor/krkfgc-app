import { describe, expect, it } from 'vitest'
import { BreakInput, countdown, timerInputs, timerTarget, toBreakState } from './break'

const at = (iso: string) => new Date(iso).getTime()

describe('timerTarget', () => {
  it('is today at HH:MM in Warsaw winter time (UTC+1)', () => {
    expect(timerTarget({ hh: 18, mm: 30, tomorrow: false }, at('2026-12-14T10:00:00Z'))).toBe(
      '2026-12-14T17:30:00.000Z',
    )
  })

  it('is in Warsaw summer time (UTC+2) in July', () => {
    expect(timerTarget({ hh: 18, mm: 0, tomorrow: false }, at('2027-07-01T10:00:00Z'))).toBe(
      '2027-07-01T16:00:00.000Z',
    )
  })

  it('uses the Warsaw date, not the UTC date, just after midnight in Warsaw', () => {
    // 23:30 UTC on the 14th is 00:30 on the 15th in Warsaw.
    expect(timerTarget({ hh: 18, mm: 0, tomorrow: false }, at('2026-12-14T23:30:00Z'))).toBe(
      '2026-12-15T17:00:00.000Z',
    )
  })

  it('with "tomorrow" is the next Warsaw day, across the end of a month', () => {
    expect(timerTarget({ hh: 1, mm: 0, tomorrow: true }, at('2026-12-31T20:00:00Z'))).toBe(
      '2027-01-01T00:00:00.000Z',
    )
  })

  it('with "tomorrow" across the spring DST change keeps the wall time', () => {
    // Saturday 27 March 2027 is CET; Sunday 28 March is CEST.
    expect(timerTarget({ hh: 19, mm: 0, tomorrow: true }, at('2027-03-27T19:00:00Z'))).toBe(
      '2027-03-28T17:00:00.000Z',
    )
  })

  it('with "tomorrow" across the autumn DST change keeps the wall time', () => {
    // Saturday 24 October 2026 is CEST; Sunday 25 October is CET.
    expect(timerTarget({ hh: 19, mm: 0, tomorrow: true }, at('2026-10-24T17:00:00Z'))).toBe(
      '2026-10-25T18:00:00.000Z',
    )
  })

  it('moves a time in the spring DST gap forward by the hour that does not exist', () => {
    // 02:30 on 28 March 2027 never happens in Warsaw; the clock goes 02:00 → 03:00.
    expect(timerTarget({ hh: 2, mm: 30, tomorrow: false }, at('2027-03-28T00:10:00Z'))).toBe(
      '2027-03-28T01:30:00.000Z',
    )
  })

  it('picks the second 02:30 in the autumn DST overlap', () => {
    expect(timerTarget({ hh: 2, mm: 30, tomorrow: false }, at('2026-10-25T00:10:00Z'))).toBe(
      '2026-10-25T01:30:00.000Z',
    )
  })
})

describe('timerInputs', () => {
  it('gives the target as HH:MM in Warsaw, without "tomorrow" on the same day', () => {
    expect(timerInputs('2026-12-14T17:30:00.000Z', at('2026-12-14T10:00:00Z'))).toEqual({
      hh: 18,
      mm: 30,
      tomorrow: false,
    })
  })

  it('ticks "tomorrow" before midnight and clears it after midnight, for the same target', () => {
    const target = '2026-12-15T00:30:00.000Z' // 01:30 on the 15th in Warsaw
    expect(timerInputs(target, at('2026-12-14T22:00:00Z'))).toEqual({
      hh: 1,
      mm: 30,
      tomorrow: true,
    })
    expect(timerInputs(target, at('2026-12-14T23:10:00Z'))).toEqual({
      hh: 1,
      mm: 30,
      tomorrow: false,
    })
  })

  it('round-trips with timerTarget across the spring DST change', () => {
    const now = at('2027-03-27T19:00:00Z')
    const inputs = { hh: 19, mm: 0, tomorrow: true }
    expect(timerInputs(timerTarget(inputs, now), now)).toEqual(inputs)
  })

  it('starts a room with no target at the next whole hour in Warsaw', () => {
    expect(timerInputs(null, at('2026-12-14T10:20:00Z'))).toEqual({
      hh: 12,
      mm: 0,
      tomorrow: false,
    })
    expect(timerInputs(null, at('2026-12-14T22:20:00Z'))).toEqual({ hh: 0, mm: 0, tomorrow: true })
  })
})

describe('countdown', () => {
  const target = '2026-12-14T17:00:00.000Z'

  it('splits the time left into hours, minutes and seconds', () => {
    expect(countdown(target, at('2026-12-14T15:58:55Z'))).toEqual({ h: 1, m: 1, s: 5 })
  })

  it('rounds a part second up, so the last second shows 0:00:01', () => {
    expect(countdown(target, at('2026-12-14T16:59:59.400Z'))).toEqual({ h: 0, m: 0, s: 1 })
  })

  it('counts hours past 24 instead of wrapping', () => {
    expect(countdown(target, at('2026-12-13T14:00:00Z'))).toEqual({ h: 27, m: 0, s: 0 })
  })

  it('is done at the target and after it', () => {
    expect(countdown(target, at(target))).toBe('done')
    expect(countdown(target, at('2026-12-14T18:00:00Z'))).toBe('done')
  })
})

const valid = {
  showMessage: true,
  messageType: 'custom',
  customAbove: 'Next up',
  customText: 'Top 8',
  timer: { hh: 18, mm: 0, tomorrow: false },
  showTips: true,
} as const

describe('BreakInput', () => {
  it('accepts the break tab, trimming the text', () => {
    expect(BreakInput.parse({ ...valid, customText: '  Top 8 ' })).toEqual(valid)
  })

  it.each([
    ['an unknown message type', { messageType: 'other' }, 'Pick a message type'],
    [
      'a line above over 64 characters',
      { customAbove: 'x'.repeat(65) },
      'The line above is at most 64 characters',
    ],
    [
      'a message over 64 characters',
      { customText: 'x'.repeat(65) },
      'A message is at most 64 characters',
    ],
    ['hour 24', { timer: { hh: 24, mm: 0, tomorrow: false } }, 'The hour is 0 to 23'],
    ['minute 60', { timer: { hh: 18, mm: 60, tomorrow: false } }, 'The minute is 0 to 59'],
    [
      'a cleared minute (null)',
      { timer: { hh: 18, mm: null, tomorrow: false } },
      'The minute is 0 to 59',
    ],
  ])('rejects %s', (_label, change, message) => {
    const result = BreakInput.safeParse({ ...valid, ...change })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe(message)
  })

  it.each([
    ['empty', ''],
    ['blank', '   '],
  ])('rejects a custom message that is %s, on its field', (_label, customText) => {
    const result = BreakInput.safeParse({ ...valid, customText })
    expect(result.success).toBe(false)
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ['customText'],
        message: 'Write a message, or pick another type',
      }),
    ])
  })

  it('accepts an empty custom text when another message type is picked', () => {
    expect(BreakInput.safeParse({ ...valid, messageType: 'default', customText: '' }).success).toBe(
      true,
    )
  })
})

describe('toBreakState', () => {
  const now = at('2026-12-14T18:00:00Z') // 19:00 in Warsaw

  it('stores the timer as its target instant', () => {
    const input = {
      ...valid,
      messageType: 'timer' as const,
      timer: { hh: 20, mm: 15, tomorrow: false },
    }
    expect(toBreakState(input, now)).toEqual({
      ok: true,
      state: {
        showMessage: true,
        messageType: 'timer',
        customAbove: 'Next up',
        customText: 'Top 8',
        timerTarget: '2026-12-14T19:15:00.000Z',
        showTips: true,
      },
    })
  })

  it('rejects a timer time that has passed, saying what to do', () => {
    const input = {
      ...valid,
      messageType: 'timer' as const,
      timer: { hh: 18, mm: 5, tomorrow: false },
    }
    expect(toBreakState(input, now)).toEqual({
      ok: false,
      field: 'timer',
      message: '18:05 has passed. Tick "tomorrow" for 18:05 tomorrow.',
    })
  })

  it('rejects the current minute: the target must be in the future', () => {
    const input = {
      ...valid,
      messageType: 'timer' as const,
      timer: { hh: 19, mm: 0, tomorrow: false },
    }
    expect(toBreakState(input, now).ok).toBe(false)
  })

  it('ignores a past timer when the message is not a timer', () => {
    const input = { ...valid, timer: { hh: 18, mm: 5, tomorrow: false } }
    expect(toBreakState(input, now)).toMatchObject({
      ok: true,
      state: { messageType: 'custom', timerTarget: '2026-12-14T17:05:00.000Z' },
    })
  })
})
