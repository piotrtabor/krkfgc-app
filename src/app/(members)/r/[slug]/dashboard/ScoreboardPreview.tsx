'use client'

import type { CSSProperties } from 'react'

import type { ScoreboardDraft, ScoreField } from '@/dashboard/draft'
import { CANVAS_HEIGHT, CANVAS_WIDTH, Canvas } from '@/overlays/Canvas'
import { type ScoreboardFieldName, ScoreboardOverlay } from '@/overlays/ScoreboardOverlay'
import type { Snapshot } from '@/rooms/snapshot'

// Half size: a player box is about 248×25 px (issue 06, Decisions).
const SCALE = 0.5

/** Each box's input, by its accessible name; errors under the preview name it too. */
export const PREVIEW_LABELS: Record<ScoreboardFieldName, string> = {
  title: 'Title',
  p1Name: 'P1 name',
  p1Score: 'P1 score',
  p2Name: 'P2 name',
  p2Score: 'P2 score',
}

// A bare <input>, not shadcn's Input (U1): the input is the text (issue 06,
// Decisions), so it has no box of its own, takes the overlay's font and
// size, and shows an outline only to say it can be edited.
const fieldClass =
  'w-full bg-transparent text-center outline-white/60 hover:outline-4 focus:outline-4 focus:outline-white'
// Number inputs without the spinner, which would cover a one-digit score.
const scoreClass = `${fieldClass} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`

/**
 * The desktop scoreboard tab (D2): the draft game's screenshot with the
 * scoreboard drawn on it, and the inputs in the texts' places.
 */
export function ScoreboardPreview({
  overlay,
  screenshot,
  shown,
  isDraft,
  edit,
}: {
  overlay: Snapshot
  screenshot: string | null
  shown: ScoreboardDraft
  isDraft: boolean
  edit: (patch: Partial<ScoreboardDraft>) => void
}) {
  const score = (field: ScoreField) => (
    <input
      aria-label={PREVIEW_LABELS[field]}
      type="number"
      min={0}
      className={scoreClass}
      // A cleared field is null in the draft, '' in the input (issue 05).
      value={shown[field] ?? ''}
      onChange={(e) =>
        edit({ [field]: Number.isNaN(e.target.valueAsNumber) ? null : e.target.valueAsNumber })
      }
    />
  )
  const text = (field: 'title' | 'p1Name' | 'p2Name') => (
    <input
      aria-label={PREVIEW_LABELS[field]}
      className={fieldClass}
      value={shown[field]}
      onChange={(e) => edit({ [field]: e.target.value })}
    />
  )

  return (
    <div
      data-testid="scoreboard-preview"
      className="relative mx-auto overflow-hidden bg-black"
      // `<Canvas>` scales by this variable; set here, it overrides the page's.
      style={
        {
          width: CANVAS_WIDTH * SCALE,
          height: CANVAS_HEIGHT * SCALE,
          '--canvas-scale': SCALE,
        } as CSSProperties
      }
    >
      {screenshot && (
        // eslint-disable-next-line @next/next/no-img-element -- a library URL, versioned for caching (L4)
        <img
          data-testid="preview-screenshot"
          src={screenshot}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
      )}
      {isDraft && (
        // Under the boxes, so the inputs stay readable (issue 06, Decisions).
        <div className="absolute inset-0 bg-red-800/40">
          <span className="absolute bottom-4 left-4 text-4xl font-bold text-white">DRAFT!</span>
        </div>
      )}
      <Canvas>
        <ScoreboardOverlay
          snapshot={overlay}
          fields={{
            title: text('title'),
            p1Name: text('p1Name'),
            p2Name: text('p2Name'),
            p1Score: score('p1Score'),
            p2Score: score('p2Score'),
          }}
        />
      </Canvas>
    </div>
  )
}
