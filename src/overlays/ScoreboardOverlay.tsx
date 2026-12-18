import type { CSSProperties, ReactNode } from 'react'

import type { Snapshot } from '@/rooms/snapshot'

import { BoxImage } from './BoxImage'
import { fitFontSize } from './fitText'
import { overlayFont } from './font'
import { PlayerBox } from './PlayerBox'
import { TitleBox } from './TitleBox'

// Sizes from today's Overlay.module.css (0019).
const BOX_WIDTH = 496.6
const BOX_HEIGHT = 49
const NAME_WIDTH = 440
// The part of the name cell you can see: between the box's slanted inner
// edge and the score. Measured from PlayerBox's shape at text height.
const NAME_VISIBLE_WIDTH = 340
const SCORE_WIDTH = 126
const NAME_SIZE = 26
// Below this a name is hard to read on a 720p stream, so it ends in an
// ellipsis instead of shrinking further.
const NAME_MIN_SIZE = 16
// The scoreboard logo's box, centered under the HUD (0019).
const LOGO_WIDTH = 120
const LOGO_HEIGHT = 136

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
 * The dashboard's inputs, drawn where the texts go (D2). Each one sits in
 * the text's place, at the text's fitted size, so it inherits the font.
 */
export type ScoreboardFields = Record<ScoreboardFieldName, ReactNode>
export type ScoreboardFieldName = 'title' | 'p1Name' | 'p2Name' | 'p1Score' | 'p2Score'

/**
 * A player name, shrunk to fit its cell. The span, not the cell, clips:
 * `text-overflow` does nothing on a flex container's own text.
 */
function Name({ name, testId, field }: { name: string; testId: string; field?: ReactNode }) {
  const fontSize = fitFontSize(name, {
    maxWidth: NAME_VISIBLE_WIDTH,
    base: NAME_SIZE,
    min: NAME_MIN_SIZE,
  })
  return (
    <span
      data-testid={testId}
      style={{
        display: 'block',
        maxWidth: NAME_VISIBLE_WIDTH,
        // A field fills the visible part; a text is as wide as it needs.
        width: field ? NAME_VISIBLE_WIDTH : undefined,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        fontSize,
      }}
    >
      {field ?? name}
    </span>
  )
}

/**
 * The scoreboard overlay (0037): P1 and P2 boxes with names and scores, the
 * title box and the scoreboard logo, placed by the game's HUD layout.
 * The dashboard's preview passes `fields`; the stream never does.
 */
export function ScoreboardOverlay({
  snapshot,
  fields,
}: {
  snapshot: Snapshot
  fields?: ScoreboardFields
}) {
  const { scoreboard, colors } = snapshot
  const { boxes } = scoreboard
  const layout = scoreboard.game?.hudLayout

  const box: CSSProperties = { position: 'relative', width: BOX_WIDTH, height: BOX_HEIGHT }

  return (
    // `lang` also reaches the dashboard's preview, for DINish's Polish accents (0044).
    <div lang="pl" style={{ ...overlayFont, color: colors.text }}>
      <TitleBox
        title={scoreboard.title}
        top={layout?.titleTop ?? 0}
        colors={colors}
        image={boxes?.title.url}
        field={fields?.title}
      />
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
          {boxes ? (
            <BoxImage url={boxes.p1.url} testId="p1-box-image" />
          ) : (
            <PlayerBox side="p1" colors={colors} />
          )}
          <div style={{ ...cell, left: 0, width: NAME_WIDTH }}>
            <Name name={scoreboard.p1Name} testId="p1-name" field={fields?.p1Name} />
          </div>
          <div
            style={{ ...cell, right: 0, width: SCORE_WIDTH, fontSize: 36 }}
            data-testid="p1-score"
          >
            {fields?.p1Score ?? scoreboard.p1Score}
          </div>
        </div>
        <div style={box} data-testid="p2">
          {boxes ? (
            <BoxImage url={boxes.p2.url} testId="p2-box-image" />
          ) : (
            <PlayerBox side="p2" colors={colors} />
          )}
          <div style={{ ...cell, right: 0, width: NAME_WIDTH }}>
            <Name name={scoreboard.p2Name} testId="p2-name" field={fields?.p2Name} />
          </div>
          <div
            style={{ ...cell, left: 0, width: SCORE_WIDTH, fontSize: 36 }}
            data-testid="p2-score"
          >
            {fields?.p2Score ?? scoreboard.p2Score}
          </div>
        </div>
      </div>
      {scoreboard.logo && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            top: layout?.logoTop ?? 0,
            width: LOGO_WIDTH,
            height: LOGO_HEIGHT,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a library URL, versioned for caching (L4) */}
          <img
            data-testid="scoreboard-logo"
            src={scoreboard.logo.url}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>
      )}
    </div>
  )
}
