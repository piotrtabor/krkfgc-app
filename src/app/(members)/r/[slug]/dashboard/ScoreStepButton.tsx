import { Minus, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { ScoreField, ScoreStep } from '@/dashboard/draft'

/** A + or − button for one player's score (D12). */
export function ScoreStepButton({
  player,
  by,
  stepScore,
}: {
  player: 'p1' | 'p2'
  by: ScoreStep
  stepScore: (field: ScoreField, by: ScoreStep) => void
}) {
  const name = player.toUpperCase()
  return (
    <Button
      type="button"
      variant="outline"
      // 44 px, big enough for a finger. touch-manipulation: two quick taps
      // are two points, not a zoom.
      className="size-11 touch-manipulation"
      aria-label={by === 1 ? `Add 1 to ${name}` : `Take 1 from ${name}`}
      onClick={() => stepScore(`${player}Score`, by)}
    >
      {by === 1 ? <Plus /> : <Minus />}
    </Button>
  )
}
