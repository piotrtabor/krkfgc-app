'use client'

import { useReducer, useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'

import { useRoomFeed } from '@/realtime/client'
import type { SaveScoreboardResult } from '@/rooms/commands'
import type { DashboardSnapshot, LastSave } from '@/rooms/snapshot'

import { type ScoreboardDraft, draftReducer, saveErrorMessage, shown } from './draft'

export type SaveScoreboard = (values: ScoreboardDraft) => Promise<SaveScoreboardResult>

/**
 * The scoreboard tab's draft, kept live by the dashboard feed. Feed
 * messages reach the reducer from the feed's own event handler, so a remote
 * save never overwrites an open draft (0009) and needs no effect.
 */
export function useRoomDraft(slug: string, initial: DashboardSnapshot, save: SaveScoreboard) {
  const [state, dispatch] = useReducer(draftReducer, {
    saved: initial.dashboard.scoreboard.saved,
    savedAt: initial.dashboard.scoreboard.lastSave?.at ?? null,
    draft: null,
  })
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
    toast(`${last.by} saved the scoreboard`)
  }

  const { snapshot, status } = useRoomFeed(slug, 'dashboard', initial, (next, previousSnapshot) => {
    dispatch({
      type: 'remote',
      saved: next.dashboard.scoreboard.saved,
      at: next.dashboard.scoreboard.lastSave?.at ?? null,
    })
    const last = next.dashboard.scoreboard.lastSave
    const previous = (previousSnapshot ?? initial).dashboard.scoreboard.lastSave
    if (!last || last.at === previous?.at || ownSaveTimes.current.has(last.at)) return
    if (saving.current) savesDuringOwnSave.current.push(last)
    else notice(last)
  })
  const current = snapshot ?? initial

  const saveNow = () =>
    startTransition(async () => {
      saving.current = true
      const result = await save(shown(state)).finally(() => {
        saving.current = false
      })
      const own = result.ok ? result.savedAt : null
      if (own) ownSaveTimes.current.add(own)
      const others = savesDuringOwnSave.current.filter((last) => last.at !== own)
      savesDuringOwnSave.current = []
      if (others.length) notice(others[others.length - 1])

      if (result.ok) {
        dispatch({ type: 'saved', saved: result.saved, at: result.savedAt })
        setErrors({})
        setMessage('Saved')
      } else {
        setErrors(result.details ?? {})
        setMessage(saveErrorMessage(result))
      }
    })

  return {
    shown: shown(state),
    isDraft: state.draft !== null,
    edit: (patch: Partial<ScoreboardDraft>) => dispatch({ type: 'edit', patch }),
    undo: () => dispatch({ type: 'undo' }),
    reset: () => dispatch({ type: 'reset' }),
    swapNames: () => dispatch({ type: 'swapNames' }),
    save: saveNow,
    pending,
    errors,
    message,
    lastSave: current.dashboard.scoreboard.lastSave,
    lastSaveIsNew:
      highlightedSaveAt !== null && current.dashboard.scoreboard.lastSave?.at === highlightedSaveAt,
    games: current.dashboard.games,
    titlePresets: current.dashboard.titlePresets,
    status,
  }
}
