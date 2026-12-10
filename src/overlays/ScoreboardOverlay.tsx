import type { CSSProperties } from 'react'

import type { Snapshot } from '@/rooms/snapshot'

import { PlayerBox } from './PlayerBox'

// Sizes from today's Overlay.module.css (0019).
const BOX_WIDTH = 496.6
const BOX_HEIGHT = 49
const NAME_WIDTH = 440
const SCORE_WIDTH = 126

const cell: CSSProperties = {
  position: 'absolute',
  top: 2,
  height: '100%',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  whiteSpace: 'nowrap',
}

/**
 * The scoreboard overlay (0037): P1 and P2 boxes with names and scores,
 * placed by the game's HUD layout. The title box and scoreboard logo arrive
 * in issue 05.
 */
export function ScoreboardOverlay({ snapshot }: { snapshot: Snapshot }) {
  const { scoreboard, colours } = snapshot
  const layout = scoreboard.game?.hudLayout

  const box: CSSProperties = { position: 'relative', width: BOX_WIDTH, height: BOX_HEIGHT }

  return (
    // A generic font until DINish arrives in issue 12 (0044).
    <div style={{ color: colours.text, fontFamily: 'Arial, sans-serif' }}>
      <div
        style={{
          position: 'absolute',
          top: layout?.playersTop ?? 0,
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div style={{ ...box, marginRight: layout?.playersGap ?? 0 }} data-testid="p1">
          <PlayerBox side="p1" colours={colours} />
          <div style={{ ...cell, left: 0, width: NAME_WIDTH, fontSize: 26 }} data-testid="p1-name">
            {scoreboard.p1Name}
          </div>
          <div style={{ ...cell, right: 0, width: SCORE_WIDTH, fontSize: 36 }} data-testid="p1-score">
            {scoreboard.p1Score}
          </div>
        </div>
        <div style={box} data-testid="p2">
          <PlayerBox side="p2" colours={colours} />
          <div style={{ ...cell, right: 0, width: NAME_WIDTH, fontSize: 26 }} data-testid="p2-name">
            {scoreboard.p2Name}
          </div>
          <div style={{ ...cell, left: 0, width: SCORE_WIDTH, fontSize: 36 }} data-testid="p2-score">
            {scoreboard.p2Score}
          </div>
        </div>
      </div>
    </div>
  )
}
