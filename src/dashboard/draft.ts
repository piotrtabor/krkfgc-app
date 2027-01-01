import { type BreakInput, type BreakState, breakStateKeys, timerInputs } from '@/live-state/break'
import { MAX_SCORE, ScoreboardInput } from '@/live-state/scoreboard'
import type { CommandResult } from '@/rooms/commands'

export type ScoreField = 'p1Score' | 'p2Score'
/** One tap on a + or − button (D12). */
export type ScoreStep = 1 | -1

/** The scoreboard tab as the form holds it: a cleared score field is `null`. */
export type ScoreboardDraft = Omit<ScoreboardInput, ScoreField> & {
  p1Score: number | null
  p2Score: number | null
}

/**
 * A tab's latest save, and the member's draft or `null`. A draft exists only
 * while it differs from the save, so DRAFT! means "the overlay doesn't show
 * what you see" (issue 05, Decisions). `S` is the saved form, `D` the form
 * the fields hold.
 */
export type TabDraftState<S extends D, D> = {
  saved: S
  /** When `saved` was saved (ISO), so a late answer can't replace a newer save. */
  savedAt: string | null
  draft: D | null
}

export type TabDraftAction<S, D> =
  | { type: 'edit'; patch: Partial<D> }
  | { type: 'undo' }
  /** A save from the feed. It never overwrites an open draft (0009). */
  | { type: 'remote'; saved: S; at: string | null }
  /**
   * Our own save went through. The feed may already have brought a newer
   * save from another tab; the last save wins (0009).
   */
  | { type: 'saved'; saved: S; at: string }

export const shown = <S extends D, D>(state: TabDraftState<S, D>): D => state.draft ?? state.saved

/** The draft rules every dashboard tab shares; `same` says when a draft matches the save. */
function tabDraftReducer<S extends D, D>(same: (draft: D, saved: S) => boolean) {
  const withDraft = (saved: S, savedAt: string | null, draft: D | null) => ({
    saved,
    savedAt,
    draft: draft && !same(draft, saved) ? draft : null,
  })
  return (state: TabDraftState<S, D>, action: TabDraftAction<S, D>): TabDraftState<S, D> => {
    switch (action.type) {
      case 'edit':
        return withDraft(state.saved, state.savedAt, { ...shown(state), ...action.patch })
      case 'undo':
        return { ...state, draft: null }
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
}

const scoreboardKeys = ScoreboardInput.keyof().options

const scoreboardDraftRules = tabDraftReducer<ScoreboardInput, ScoreboardDraft>((a, b) =>
  scoreboardKeys.every((key) => a[key] === b[key]),
)

export type DraftState = TabDraftState<ScoreboardInput, ScoreboardDraft>
export type DraftAction =
  | TabDraftAction<ScoreboardInput, ScoreboardDraft>
  | { type: 'reset' }
  | { type: 'swapNames' }
  /** The + and − buttons (D12). */
  | { type: 'stepScore'; field: ScoreField; by: ScoreStep }

export function draftReducer(state: DraftState, action: DraftAction): DraftState {
  const current = shown(state)
  switch (action.type) {
    case 'reset':
      // Between matches: the next players, the same game and title.
      return scoreboardDraftRules(state, {
        type: 'edit',
        patch: { p1Name: '', p2Name: '', p1Score: 0, p2Score: 0 },
      })
    case 'swapNames':
      return scoreboardDraftRules(state, {
        type: 'edit',
        patch: { p1Name: current.p2Name, p2Name: current.p1Name },
      })
    case 'stepScore': {
      // An empty score counts as 0 (issue 17, Decisions).
      const score = (current[action.field] ?? 0) + action.by
      return scoreboardDraftRules(state, {
        type: 'edit',
        patch: { [action.field]: Math.min(MAX_SCORE, Math.max(0, score)) },
      })
    }
    default:
      return scoreboardDraftRules(state, action)
  }
}

/**
 * The break tab holds the timer as its target instant, like the save, so a
 * draft compares without a clock and "tomorrow" follows the date on its
 * own (issue 07, Decisions). The fields show it through `timerInputs`.
 */
export type BreakDraftState = TabDraftState<BreakState, BreakState>
export const breakDraftReducer = tabDraftReducer<BreakState, BreakState>((a, b) =>
  breakStateKeys.every((key) => a[key] === b[key]),
)

/** What the break tab sends: HH:MM and "tomorrow", converted on the server (D7). */
export function toBreakInput({ timerTarget, ...rest }: BreakState, now: number): BreakInput {
  return { ...rest, timer: timerInputs(timerTarget, now) }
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
