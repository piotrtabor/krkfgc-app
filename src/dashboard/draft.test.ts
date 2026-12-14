import { describe, expect, it } from 'vitest'

import type { ScoreboardInput } from '@/live-state/scoreboard'

import { type DraftState, draftReducer, saveErrorMessage, shown } from './draft'

const saved: ScoreboardInput = {
  game: 1,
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

  it('Reset clears names and scores, keeping the game and title', () => {
    const state = draftReducer(clean, { type: 'reset' })
    expect(shown(state)).toEqual({
      game: 1,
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
