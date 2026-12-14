import type { ScoreboardInput } from '@/live-state/scoreboard'
import type { CommandResult } from '@/rooms/commands'

/** The scoreboard tab as the form holds it: a cleared score field is `null`. */
export type ScoreboardDraft = Omit<ScoreboardInput, 'p1Score' | 'p2Score'> & {
  p1Score: number | null
  p2Score: number | null
}

/**
 * The latest save, and the member's draft or `null`. A draft exists only
 * while it differs from the save, so DRAFT! means "the overlay doesn't show
 * what you see" (issue 05, Decisions).
 */
export type DraftState = { saved: ScoreboardInput; draft: ScoreboardDraft | null }

export type DraftAction =
  | { type: 'edit'; patch: Partial<ScoreboardDraft> }
  | { type: 'undo' }
  | { type: 'reset' }
  | { type: 'swapNames' }
  /** A save from the feed. It never overwrites an open draft (0009). */
  | { type: 'remote'; saved: ScoreboardInput }
  /** Our own save went through. */
  | { type: 'saved'; saved: ScoreboardInput }

export const shown = (state: DraftState): ScoreboardDraft => state.draft ?? state.saved

const keys = ['game', 'title', 'p1Name', 'p2Name', 'p1Score', 'p2Score'] as const

function sameScoreboard(a: ScoreboardDraft, b: ScoreboardDraft) {
  return keys.every((key) => a[key] === b[key])
}

/** Keeps the draft only if it differs from the save. */
function withDraft(saved: ScoreboardInput, draft: ScoreboardDraft | null): DraftState {
  return { saved, draft: draft && !sameScoreboard(draft, saved) ? draft : null }
}

export function draftReducer(state: DraftState, action: DraftAction): DraftState {
  const current = shown(state)
  switch (action.type) {
    case 'edit':
      return withDraft(state.saved, { ...current, ...action.patch })
    case 'undo':
      return { saved: state.saved, draft: null }
    case 'reset':
      // As in the old app: names and scores, not the game or title.
      return withDraft(state.saved, { ...current, p1Name: '', p2Name: '', p1Score: 0, p2Score: 0 })
    case 'swapNames':
      return withDraft(state.saved, { ...current, p1Name: current.p2Name, p2Name: current.p1Name })
    case 'remote':
      return withDraft(action.saved, state.draft)
    case 'saved':
      return { saved: action.saved, draft: null }
  }
}

/** What the member reads when a save fails: never a bare error code. */
export function saveErrorMessage(result: Extract<CommandResult, { ok: false }>): string {
  switch (result.error) {
    case 'invalid':
      return 'Not saved: fix the fields marked below.'
    case 'rate-limited':
      return `Too many saves. Wait ${result.retryAfterS} s and try again.`
    case 'unauthenticated':
      return 'Not saved: you are signed out. Sign in again; your draft stays here.'
    case 'not-found':
      return 'Not saved: this room no longer exists.'
    default:
      return 'Not saved: something went wrong. Try again.'
  }
}
