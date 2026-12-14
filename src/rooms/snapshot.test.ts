import { describe, expect, it } from 'vitest'

import type { Game, Room } from '@/payload-types'

import { toSnapshot } from './snapshot'

const colors = {
  boxFillCenter: '#000001',
  boxFillMiddle: '#000002',
  boxFillEdge: '#000003',
  boxFrameCenter: '#000004',
  boxFrameMiddle: '#000005',
  boxFrameEdge: '#000006',
  titleBoxTop: '#000007',
  titleBoxBottom: '#000008',
  text: '#ffffff',
}

const game: Game = {
  id: 7,
  name: 'Tekken 8',
  shortCode: 't8',
  hudLayout: { playersTop: 14, playersGap: 580, titleTop: 0, logoTop: 922 },
  createdAt: '',
  updatedAt: '',
}

const room = (liveGame: Room['liveScoreboard']['game']): Room => ({
  id: 1,
  slug: 'stacja-1',
  name: 'Stacja 1',
  createdBy: 3,
  themeName: 'bijatyki',
  colors,
  roomSettings: {},
  liveScoreboard: {
    game: liveGame,
    title: 'Top 8',
    p1Name: 'A',
    p2Name: null,
    p1Score: 1,
    p2Score: 2,
  },
  createdAt: '',
  updatedAt: '',
})

describe('toSnapshot', () => {
  it('projects the room, its colors and its populated game', () => {
    expect(toSnapshot(room(game), 'overlay')).toEqual({
      slug: 'stacja-1',
      colors,
      scoreboard: {
        title: 'Top 8',
        p1Name: 'A',
        p2Name: '',
        p1Score: 1,
        p2Score: 2,
        game: { name: 'Tekken 8', shortCode: 't8', hudLayout: game.hudLayout },
      },
    })
  })

  it('has no game when the relationship was not populated', () => {
    expect(toSnapshot(room(7), 'overlay').scoreboard.game).toBeNull()
  })

  it('never sends member data to overlays (0031)', () => {
    const json = JSON.stringify(toSnapshot(room(game), 'overlay'))
    expect(json).not.toContain('createdBy')
  })
})
