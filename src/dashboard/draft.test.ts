import { describe, expect, it } from 'vitest'

import type { BreakState } from '@/live-state/break'
import type { ScoreboardInput } from '@/live-state/scoreboard'

import {
  type BreakDraftState,
  type DraftState,
  breakDraftReducer,
  draftReducer,
  saveErrorMessage,
  shown,
  toBreakInput,
} from './draft'

const saved: ScoreboardInput = {
  game: 1,
  logo: 2,
  title: 'KRK FGC SF6 Swiss',
  p1Name: 'Daigo',
  p2Name: 'Justin',
  p1Score: 2,
  p2Score: 1,
}
const T1 = '2026-12-14T18:00:01.000Z'
const T2 = '2026-12-14T18:00:02.000Z'
const clean: DraftState = { saved, savedAt: null, draft: null }

describe('draftReducer', () => {
  it('starts a draft on an edit and shows it', () => {
    const state = draftReducer(clean, { type: 'edit', patch: { p1Name: 'Tokido' } })
    expect(state.draft).toEqual({ ...saved, p1Name: 'Tokido' })
    expect(shown(state).p1Name).toBe('Tokido')
  })

  it('closes the draft when edits bring it back to the save', () => {
    const edited = draftReducer(clean, { type: 'edit', patch: { p1Name: 'Daigo U' } })
    expect(draftReducer(edited, { type: 'edit', patch: { p1Name: 'Daigo' } }).draft).toBeNull()
  })

  it('keeps a cleared score as null in the draft', () => {
    const state = draftReducer(clean, { type: 'edit', patch: { p2Score: null } })
    expect(shown(state).p2Score).toBeNull()
  })

  it('Undo drops the draft and shows the latest save', () => {
    const edited = draftReducer(clean, { type: 'edit', patch: { title: 'Grand Finals' } })
    const remote = { ...saved, p1Score: 3 }
    const updated = draftReducer(edited, { type: 'remote', saved: remote, at: T1 })
    const undone = draftReducer(updated, { type: 'undo' })
    expect(undone).toEqual({ saved: remote, savedAt: T1, draft: null })
  })

  it('Reset clears names and scores, keeping the game, logo and title', () => {
    const state = draftReducer(clean, { type: 'reset' })
    expect(shown(state)).toEqual({
      game: 1,
      logo: 2,
      title: 'KRK FGC SF6 Swiss',
      p1Name: '',
      p2Name: '',
      p1Score: 0,
      p2Score: 0,
    })
  })

  it('Swap names swaps the names, not the scores', () => {
    const state = draftReducer(clean, { type: 'swapNames' })
    expect(shown(state)).toMatchObject({
      p1Name: 'Justin',
      p2Name: 'Daigo',
      p1Score: 2,
      p2Score: 1,
    })
    expect(draftReducer(state, { type: 'swapNames' }).draft).toBeNull()
  })

  it.each([
    ['+ adds one', 2, 1, 3],
    ['− takes one away', 2, -1, 1],
    ['− at 0 stays at 0', 0, -1, 0],
    ['+ at 999 stays at 999, the most a save accepts', 999, 1, 999],
    ['+ on an empty score makes it 1', null, 1, 1],
    ['− on an empty score makes it 0', null, -1, 0],
  ] as const)('a score step: %s', (_name, from, by, to) => {
    const start = draftReducer(clean, { type: 'edit', patch: { p1Score: from } })
    const state = draftReducer(start, { type: 'stepScore', field: 'p1Score', by })
    expect(shown(state)).toEqual({ ...saved, p1Score: to })
  })

  it('stepping a score back to the save closes the draft', () => {
    const up = draftReducer(clean, { type: 'stepScore', field: 'p2Score', by: 1 })
    expect(up.draft).toEqual({ ...saved, p2Score: 2 })
    expect(draftReducer(up, { type: 'stepScore', field: 'p2Score', by: -1 }).draft).toBeNull()
  })

  it('a remote update without a draft shows the new save', () => {
    const remote = { ...saved, game: 2, p2Name: 'MenaRD' }
    const state = draftReducer(clean, { type: 'remote', saved: remote, at: T1 })
    expect(shown(state)).toEqual(remote)
  })

  it('a remote update never overwrites an open draft', () => {
    const edited = draftReducer(clean, { type: 'edit', patch: { p1Score: 3 } })
    const remote = { ...saved, game: 2, p2Name: 'MenaRD' }
    const state = draftReducer(edited, { type: 'remote', saved: remote, at: T1 })
    expect(state.saved).toEqual(remote)
    expect(shown(state)).toEqual({ ...saved, p1Score: 3 })
  })

  it('a remote save of exactly the draft closes it', () => {
    const edited = draftReducer(clean, { type: 'edit', patch: { p1Score: 3 } })
    const state = draftReducer(edited, { type: 'remote', saved: { ...saved, p1Score: 3 }, at: T1 })
    expect(state.draft).toBeNull()
  })

  it('our own save becomes the save and closes the draft', () => {
    const edited = draftReducer(clean, { type: 'edit', patch: { p1Score: 3 } })
    const mine = { ...saved, p1Score: 3 }
    expect(draftReducer(edited, { type: 'saved', saved: mine, at: T1 })).toEqual({
      saved: mine,
      savedAt: T1,
      draft: null,
    })
  })

  it('our own save never replaces a newer save that the feed brought first', () => {
    const edited = draftReducer(clean, { type: 'edit', patch: { p1Score: 3 } })
    const theirs = { ...saved, p2Name: 'MenaRD' }
    const mine = { ...saved, p1Score: 3 }
    let state = draftReducer(edited, { type: 'remote', saved: mine, at: T1 })
    state = draftReducer(state, { type: 'remote', saved: theirs, at: T2 })
    state = draftReducer(state, { type: 'saved', saved: mine, at: T1 })
    expect(state).toEqual({ saved: theirs, savedAt: T2, draft: null })
  })
})

describe('breakDraftReducer', () => {
  const savedBreak: BreakState = {
    showMessage: true,
    messageType: 'timer',
    customAbove: '',
    customText: '',
    timerTarget: '2026-12-14T17:00:00.000Z',
    showTips: true,
  }
  const cleanBreak: BreakDraftState = { saved: savedBreak, savedAt: null, draft: null }

  it('starts a draft on an edit and closes it when the edit is undone by hand', () => {
    const edited = breakDraftReducer(cleanBreak, { type: 'edit', patch: { messageType: 'custom' } })
    expect(shown(edited).messageType).toBe('custom')
    expect(edited.draft).not.toBeNull()
    expect(
      breakDraftReducer(edited, { type: 'edit', patch: { messageType: 'timer' } }).draft,
    ).toBeNull()
  })

  it('compares the timer by its target, so the same moment is no draft', () => {
    const later = breakDraftReducer(cleanBreak, {
      type: 'edit',
      patch: { timerTarget: '2026-12-14T17:30:00.000Z' },
    })
    expect(later.draft).not.toBeNull()
    const back = breakDraftReducer(later, {
      type: 'edit',
      patch: { timerTarget: '2026-12-14T17:00:00.000Z' },
    })
    expect(back.draft).toBeNull()
  })

  it('a remote break save never overwrites an open draft', () => {
    const edited = breakDraftReducer(cleanBreak, { type: 'edit', patch: { showTips: false } })
    const remote = { ...savedBreak, customText: 'Top 8' }
    const state = breakDraftReducer(edited, { type: 'remote', saved: remote, at: T1 })
    expect(state.saved).toEqual(remote)
    expect(shown(state)).toEqual({ ...savedBreak, showTips: false })
  })
})

describe('toBreakInput', () => {
  it('sends the timer as HH:MM and "tomorrow" in Warsaw, for the server to convert (D7)', () => {
    const draft = {
      ...{
        showMessage: true,
        messageType: 'timer' as const,
        customAbove: '',
        customText: '',
        showTips: true,
      },
      timerTarget: '2026-12-15T00:30:00.000Z',
    }
    const { timerTarget: _t, ...rest } = draft
    expect(toBreakInput(draft, new Date('2026-12-14T20:00:00Z').getTime())).toEqual({
      ...rest,
      timer: { hh: 1, mm: 30, tomorrow: true },
    })
  })
})

describe('saveErrorMessage', () => {
  it.each([
    [{ error: 'invalid' }, 'Not saved: fix the fields marked below.'],
    [{ error: 'rate-limited', retryAfterS: 12 }, 'Too many saves. Wait 12 s and try again.'],
    [
      { error: 'unauthenticated' },
      'Not saved: you are signed out. Sign in again; your draft stays here.',
    ],
    [{ error: 'not-found' }, 'Not saved: this room no longer exists.'],
    [{ error: 'no-theme' }, 'Not saved: something went wrong. Try again.'],
  ] as const)('%o reads "%s"', (result, text) => {
    expect(saveErrorMessage({ ok: false, ...result })).toBe(text)
  })
})
