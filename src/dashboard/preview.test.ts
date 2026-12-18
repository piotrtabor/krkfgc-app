import { describe, expect, it } from 'vitest'

import type { DashboardSnapshot } from '@/rooms/snapshot'

import type { ScoreboardDraft } from './draft'
import { previewSnapshot } from './preview'

const t8 = { playersTop: 14, playersGap: 580, titleTop: 0, logoTop: 922 }
const sf6 = { playersTop: 40, playersGap: 300, titleTop: 8, logoTop: 900 }

/** A room saved showing Tekken 8 and the kusoge logo. */
const room = {
  slug: 'stacja-1',
  scoreboard: {
    title: 'Saved title',
    p1Name: 'Saved P1',
    p2Name: 'Saved P2',
    p1Score: 0,
    p2Score: 0,
    game: { name: 'Tekken 8', shortCode: 't8', hudLayout: t8 },
    logo: { url: '/api/logos/file/kusoge.png?v=1' },
    boxes: null,
  },
  dashboard: {
    games: [
      { id: 7, name: 'Tekken 8', shortCode: 't8', hudLayout: t8, screenshot: null },
      {
        id: 8,
        name: 'Street Fighter 6',
        shortCode: 'sf6',
        hudLayout: sf6,
        screenshot: { url: '/api/game-screenshots/file/sf6.png?v=2' },
      },
    ],
    logos: [
      { id: 4, name: 'kusoge', url: '/api/logos/file/kusoge.png?v=1' },
      { id: 5, name: 'bijatyki', url: '/api/logos/file/bijatyki.png?v=1' },
    ],
  },
} as unknown as DashboardSnapshot

const draft: ScoreboardDraft = {
  game: 8,
  logo: 5,
  title: 'Top 8',
  p1Name: 'Tokido',
  p2Name: 'Daigo',
  p1Score: 2,
  p2Score: null,
}

describe('previewSnapshot', () => {
  it("draws the draft, not the save: its texts, its game's layout and its logo (D2)", () => {
    const { overlay } = previewSnapshot(room, draft)

    expect(overlay.scoreboard).toMatchObject({
      title: 'Top 8',
      p1Name: 'Tokido',
      p2Name: 'Daigo',
      p1Score: 2,
      game: { name: 'Street Fighter 6', shortCode: 'sf6', hudLayout: sf6 },
      logo: { url: '/api/logos/file/bijatyki.png?v=1' },
    })
  })

  it("puts the draft game's screenshot behind the boxes, or none without one", () => {
    expect(previewSnapshot(room, draft).screenshot).toBe('/api/game-screenshots/file/sf6.png?v=2')
    expect(previewSnapshot(room, { ...draft, game: 7 }).screenshot).toBeNull()
  })

  it('draws a game the room no longer offers as none: the default layout on black', () => {
    const { overlay, screenshot } = previewSnapshot(room, { ...draft, game: 99 })
    expect(overlay.scoreboard.game).toBeNull()
    expect(screenshot).toBeNull()
  })

  it('draws no logo for "No logo", or for a logo the room no longer offers', () => {
    expect(previewSnapshot(room, { ...draft, logo: null }).overlay.scoreboard.logo).toBeNull()
    expect(previewSnapshot(room, { ...draft, logo: 99 }).overlay.scoreboard.logo).toBeNull()
  })

  it('draws a cleared score as 0, as a save would refuse it anyway', () => {
    expect(previewSnapshot(room, draft).overlay.scoreboard.p2Score).toBe(0)
  })
})
