import { ScoreboardInput } from '@/live-state/scoreboard'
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
export type DraftState = {
  saved: ScoreboardInput
  /** When `saved` was saved (ISO), so a late answer can't replace a newer save. */
  savedAt: string | null
  draft: ScoreboardDraft | null
}

export type DraftAction =
  | { type: 'edit'; patch: Partial<ScoreboardDraft> }
  | { type: 'undo' }
  | { type: 'reset' }
  | { type: 'swapNames' }
  /** A save from the feed. It never overwrites an open draft (0009). */
  | { type: 'remote'; saved: ScoreboardInput; at: string | null }
  /**
   * Our own save went through. The feed may already have brought a newer
   * save from another tab; the last save wins (0009).
   */
  | { type: 'saved'; saved: ScoreboardInput; at: string }

export const shown = (state: DraftState): ScoreboardDraft => state.draft ?? state.saved

const keys = ScoreboardInput.keyof().options

function sameScoreboard(a: ScoreboardDraft, b: ScoreboardDraft) {
  return keys.every((key) => a[key] === b[key])
}

/** Keeps the draft only if it differs from the save. */
function withDraft(
  saved: ScoreboardInput,
  savedAt: string | null,
  draft: ScoreboardDraft | null,
): DraftState {
  return { saved, savedAt, draft: draft && !sameScoreboard(draft, saved) ? draft : null }
}

export function draftReducer(state: DraftState, action: DraftAction): DraftState {
  const current = shown(state)
  const edit = (draft: ScoreboardDraft) => withDraft(state.saved, state.savedAt, draft)
  switch (action.type) {
    case 'edit':
      return edit({ ...current, ...action.patch })
    case 'undo':
      return { ...state, draft: null }
    case 'reset':
      // Between matches: the next players, the same game and title.
      return edit({ ...current, p1Name: '', p2Name: '', p1Score: 0, p2Score: 0 })
    case 'swapNames':
      return edit({ ...current, p1Name: current.p2Name, p2Name: current.p1Name })
    case 'remote':
      return withDraft(action.saved, action.at, state.draft)
    case 'saved': {
      // ISO times in one format compare as strings.
      const newer = state.savedAt === null || action.at > state.savedAt
      return newer
        ? { saved: action.saved, savedAt: action.at, draft: null }
        : { ...state, draft: null }
    }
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
