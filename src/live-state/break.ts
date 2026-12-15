import { z } from 'zod'

/** Timers are always set in Warsaw time, whatever the server's or a PC's zone (0010). */
const ZONE = 'Europe/Warsaw'

const Hour = z
  .number({ error: 'The hour is 0 to 23' })
  .int('The hour is 0 to 23')
  .min(0, 'The hour is 0 to 23')
  .max(23, 'The hour is 0 to 23')
const Minute = z
  .number({ error: 'The minute is 0 to 59' })
  .int('The minute is 0 to 59')
  .min(0, 'The minute is 0 to 59')
  .max(59, 'The minute is 0 to 59')

export const TimerInputs = z.object({ hh: Hour, mm: Minute, tomorrow: z.boolean() })
export type TimerInputs = z.infer<typeof TimerInputs>

export const MessageType = z.enum(['default', 'custom', 'timer'], { error: 'Pick a message type' })
export type MessageType = z.infer<typeof MessageType>

/**
 * What a member saves from the break tab. The timer is in input form. An empty
 * custom message would put a blank where the message goes on stream.
 */
export const BreakInput = z
  .object({
    showMessage: z.boolean(),
    messageType: MessageType,
    customAbove: z.string().trim().max(64, 'The line above is at most 64 characters'),
    customText: z.string().trim().max(64, 'A message is at most 64 characters'),
    timer: TimerInputs,
    showTips: z.boolean(),
  })
  .refine((input) => input.messageType !== 'custom' || input.customText !== '', {
    path: ['customText'],
    message: 'Write a message, or pick another type',
  })
export type BreakInput = z.infer<typeof BreakInput>

/** What a room stores: the timer as an absolute instant (0010). */
export type BreakState = Omit<BreakInput, 'timer'> & { timerTarget: string | null }

/** A room's break before anyone saves one: the theme's default message, with tips. */
export const DEFAULT_BREAK: BreakState = {
  showMessage: true,
  messageType: 'default',
  customAbove: '',
  customText: '',
  timerTarget: null,
  showTips: true,
}

export const breakStateKeys = Object.keys(DEFAULT_BREAK) as (keyof BreakState)[]

/** `7` → `07`, for minutes and seconds. */
export const twoDigits = (n: number) => String(n).padStart(2, '0')

type WallTime = { year: number; month: number; day: number; hour: number; minute: number }

const warsawFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
})

function wallTime(instant: number): WallTime {
  const parts = Object.fromEntries(
    warsawFormat.formatToParts(instant).map(({ type, value }) => [type, Number(value)]),
  )
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
  }
}

const asUtc = (t: WallTime) => Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute)

/** Warsaw's offset from UTC at an instant, in ms. */
const offsetAt = (instant: number) =>
  asUtc(wallTime(instant)) - Math.floor(instant / 60_000) * 60_000

/**
 * The instant a Warsaw wall time names. A time in the spring gap moves
 * forward by the missing hour; a time in the autumn overlap is the second one.
 */
function fromWallTime(t: WallTime): number {
  const guess = asUtc(t)
  const first = guess - offsetAt(guess)
  const offset = offsetAt(first)
  return guess - offset
}

/** HH:MM today, or tomorrow, in Warsaw, as an ISO instant (0010). */
export function timerTarget({ hh, mm, tomorrow }: TimerInputs, now: number): string {
  const today = wallTime(now)
  // Date.UTC rolls the 32nd over into the next month.
  const day = new Date(Date.UTC(today.year, today.month - 1, today.day + (tomorrow ? 1 : 0)))
  return new Date(
    fromWallTime({
      year: day.getUTCFullYear(),
      month: day.getUTCMonth() + 1,
      day: day.getUTCDate(),
      hour: hh,
      minute: mm,
    }),
  ).toISOString()
}

const dateKey = (t: WallTime) => t.year * 10_000 + t.month * 100 + t.day

/**
 * The inverse of `timerTarget`, for the break tab. "Tomorrow" means the
 * target's Warsaw date is after today's. With no target yet, the next whole
 * hour.
 */
export function timerInputs(target: string | null, now: number): TimerInputs {
  const instant = target ? new Date(target).getTime() : Math.floor(now / 3_600_000 + 1) * 3_600_000
  const wall = wallTime(instant)
  return { hh: wall.hour, mm: wall.minute, tomorrow: dateKey(wall) > dateKey(wallTime(now)) }
}

/**
 * Time left until the target, on the server's clock (0010). A part second
 * counts as a whole one, so the display reaches 0:00:01 and then `done`
 * exactly at the target. Hours don't wrap at 24.
 */
export function countdown(
  target: string,
  serverNow: number,
): { h: number; m: number; s: number } | 'done' {
  const left = Math.ceil((new Date(target).getTime() - serverNow) / 1000)
  if (left <= 0) return 'done'
  return { h: Math.floor(left / 3600), m: Math.floor((left % 3600) / 60), s: left % 60 }
}

const hhmm = ({ hh, mm }: TimerInputs) => `${hh}:${twoDigits(mm)}`

/**
 * Turns a parsed break tab into what the room stores. A timer message must
 * point at the future; a timer that isn't shown may be in the past.
 */
export function toBreakState(
  { timer, ...rest }: BreakInput,
  now: number,
): { ok: true; state: BreakState } | { ok: false; field: 'timer'; message: string } {
  const target = timerTarget(timer, now)
  if (rest.messageType === 'timer' && new Date(target).getTime() <= now) {
    const time = hhmm(timer)
    return {
      ok: false,
      field: 'timer',
      message: `${time} has passed. Tick "tomorrow" for ${time} tomorrow.`,
    }
  }
  return { ok: true, state: { ...rest, timerTarget: target } }
}
