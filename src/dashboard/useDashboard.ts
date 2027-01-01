'use client'

import { useReducer, useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'

import type { BreakState } from '@/live-state/break'
import type { ScoreboardInput } from '@/live-state/scoreboard'
import { useRoomFeed } from '@/realtime/client'
import type { CommandResult } from '@/rooms/commands'
import type { DashboardSnapshot, LastSave, SavedTab } from '@/rooms/snapshot'

import { previewSnapshot } from './preview'

import {
  type DraftAction,
  type ScoreboardDraft,
  type ScoreField,
  type ScoreStep,
  type TabDraftAction,
  type TabDraftState,
  breakDraftReducer,
  draftReducer,
  saveErrorMessage,
  shown,
} from './draft'

type SaveResult<S> = CommandResult<{ saved: S; savedAt: string }>

/**
 * One dashboard tab's draft. Feed messages reach it through `onSnapshot`,
 * called from the feed's own event handler, so a remote save never
 * overwrites an open draft (0009) and needs no effect.
 */
function useTabDraft<S extends D, D, A = never>({
  initial,
  reducer,
  save,
  name,
  onSignedOut,
}: {
  /** A save found the session expired: the dashboard asks to sign in (0030). */
  onSignedOut: () => void
  initial: SavedTab<S>
  // `A`: actions only this tab has, such as the scoreboard's Reset.
  reducer: (state: TabDraftState<S, D>, action: A | TabDraftAction<S, D>) => TabDraftState<S, D>
  save: (values: D) => Promise<SaveResult<S>>
  /** For the notice: "Ania saved the scoreboard". */
  name: string
}) {
  const [state, dispatch] = useReducer(reducer, {
    saved: initial.saved,
    savedAt: initial.lastSave?.at ?? null,
    draft: null,
  })
  const [lastSave, setLastSave] = useState(initial.lastSave)
  // The time of a save from another tab that arrived while this one was open.
  const [highlightedSaveAt, setHighlightedSaveAt] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [pending, startTransition] = useTransition()

  // Read and written only in handlers. A save is broadcast before its server
  // action answers (0028), so saves that arrive while this tab is saving
  // wait in `savesDuringOwnSave` until its own save time is known.
  const ownSaveTimes = useRef(new Set<string>())
  const saving = useRef(false)
  const savesDuringOwnSave = useRef<LastSave[]>([])

  const notice = (last: LastSave) => {
    setHighlightedSaveAt(last.at)
    toast(`${last.by} saved the ${name}`)
  }

  const onSnapshot = (next: SavedTab<S>, previous: SavedTab<S>) => {
    dispatch({ type: 'remote', saved: next.saved, at: next.lastSave?.at ?? null })
    setLastSave(next.lastSave)
    const last = next.lastSave
    if (!last || last.at === previous.lastSave?.at || ownSaveTimes.current.has(last.at)) return
    if (saving.current) savesDuringOwnSave.current.push(last)
    else notice(last)
  }

  const saveNow = () =>
    startTransition(async () => {
      saving.current = true
      const result = await save(shown(state))
        // No answer at all (a restart, a dropped network): thrown, it would
        // take down the whole page, drafts included.
        .catch(() => null)
        .finally(() => {
          saving.current = false
        })
      const own = result?.ok ? result.savedAt : null
      if (own) ownSaveTimes.current.add(own)
      const others = savesDuringOwnSave.current.filter((last) => last.at !== own)
      savesDuringOwnSave.current = []
      if (others.length) notice(others[others.length - 1])

      if (result === null) {
        setMessage("Not saved: the server didn't answer. Try again in a moment.")
      } else if (result.ok) {
        dispatch({ type: 'saved', saved: result.saved, at: result.savedAt })
        setErrors({})
        setMessage('Saved')
      } else {
        setErrors(result.details ?? {})
        setMessage(saveErrorMessage(result))
        if (result.error === 'unauthenticated') onSignedOut()
      }
    })

  return {
    shown: shown(state),
    isDraft: state.draft !== null,
    dispatch,
    edit: (patch: Partial<D>) => dispatch({ type: 'edit', patch }),
    undo: () => dispatch({ type: 'undo' }),
    save: saveNow,
    pending,
    errors,
    message,
    lastSave,
    lastSaveIsNew: highlightedSaveAt !== null && lastSave?.at === highlightedSaveAt,
    onSnapshot,
  }
}

/** What every tab's form gets: its draft, its save and who saved it last. */
export type TabDraft<D> = {
  shown: D
  isDraft: boolean
  edit: (patch: Partial<D>) => void
  undo: () => void
  save: () => void
  pending: boolean
  errors: Record<string, string>
  message: string
  lastSave: LastSave | null
  lastSaveIsNew: boolean
}

/**
 * The dashboard: one feed for the room, and a draft per tab. Each tab keeps
 * its own draft, DRAFT! and Save, so switching tabs loses nothing.
 */
export function useDashboard(
  slug: string,
  initial: DashboardSnapshot,
  actions: {
    saveScoreboard: (values: ScoreboardDraft) => Promise<SaveResult<ScoreboardInput>>
    saveBreak: (values: BreakState) => Promise<SaveResult<BreakState>>
  },
) {
  const [signInOpen, setSignInOpen] = useState(false)
  const onSignedOut = () => setSignInOpen(true)
  const scoreboard = useTabDraft<ScoreboardInput, ScoreboardDraft, DraftAction>({
    initial: initial.dashboard.scoreboard,
    reducer: draftReducer,
    save: actions.saveScoreboard,
    name: 'scoreboard',
    onSignedOut,
  })
  const breakTab = useTabDraft({
    initial: initial.dashboard.break,
    reducer: breakDraftReducer,
    save: actions.saveBreak,
    name: 'break',
    onSignedOut,
  })

  const { snapshot, status, reconnectNow } = useRoomFeed(
    slug,
    'dashboard',
    initial,
    (next, previous) => {
      const before = (previous ?? initial).dashboard
      scoreboard.onSnapshot(next.dashboard.scoreboard, before.scoreboard)
      breakTab.onSnapshot(next.dashboard.break, before.break)
    },
    // The feed found the session gone: ask now, not only on the next Save.
    onSignedOut,
  )
  const current = snapshot ?? initial

  return {
    status,
    signIn: {
      open: signInOpen,
      setOpen: setSignInOpen,
      // A signed-out feed has stopped, and a live one may still carry the old
      // session: either way, connect again now with the new one.
      onSignedIn: () => {
        setSignInOpen(false)
        reconnectNow()
      },
    },
    scoreboard: {
      ...scoreboard,
      reset: () => scoreboard.dispatch({ type: 'reset' }),
      swapNames: () => scoreboard.dispatch({ type: 'swapNames' }),
      stepScore: (field: ScoreField, by: ScoreStep) =>
        scoreboard.dispatch({ type: 'stepScore', field, by }),
      games: current.dashboard.games,
      logos: current.dashboard.logos,
      titlePresets: current.dashboard.titlePresets,
      preview: previewSnapshot(current, scoreboard.shown),
    },
    break: { ...breakTab, hasTips: current.break.tips.length > 0 },
  }
}
