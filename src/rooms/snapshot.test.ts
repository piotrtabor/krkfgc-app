import { describe, expect, it } from 'vitest'

import type { Game, Logo, Room, User } from '@/payload-types'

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
  breakGradientTop: '#000009',
  breakGradientBottom: '#00000a',
}

const overlayTexts = {
  defaultMessage: 'Zaraz wracamy!',
  timerPrefix: 'Stream rozpocznie się za',
  tipsHeading: 'Czy wiesz, że...',
  footer: 'krkfgc.pl',
}

const game: Game = {
  id: 7,
  name: 'Tekken 8',
  shortCode: 't8',
  hudLayout: { playersTop: 14, playersGap: 580, titleTop: 0, logoTop: 922 },
  createdAt: '',
  updatedAt: '',
}

const logo = (id: number, name: string): Logo => ({
  id,
  name,
  url: `/api/logos/file/${name}.png`,
  createdAt: '',
  updatedAt: '2026-12-16T10:00:00.000Z',
})

/** A library image as a depth-1 read gives it. */
const image = (id: number, collection: string, width = 600, height = 1080) => ({
  id,
  name: `${collection} ${id}`,
  url: `/api/${collection}/file/${id}.png`,
  width,
  height,
  createdAt: '',
  updatedAt: '2026-12-16T10:00:00.000Z',
})
const version = '?v=1797415200000'

const saver = { id: 3, displayName: 'Ania', email: 'ania@example.com' } as User

const room = (liveGame: Room['liveScoreboard']['game']): Room => ({
  id: 1,
  slug: 'stacja-1',
  name: 'Stacja 1',
  createdBy: 3,
  themeName: 'bijatyki',
  colors,
  overlayTexts,
  tips: [
    { id: 'a', text: 'Tip one' },
    { id: 'b', text: 'Tip two' },
  ],
  roomSettings: { resolution: '1080' },
  boxes: { style: 'builtIn' },
  liveScoreboard: {
    game: liveGame,
    title: 'Top 8',
    p1Name: 'A',
    p2Name: null,
    p1Score: 1,
    p2Score: 2,
  },
  liveBreak: {
    showMessage: true,
    messageType: 'timer',
    customAbove: null,
    customText: 'Top 8',
    timerTarget: '2026-12-14T17:00:00.000Z',
    showTips: false,
    savedBy: saver,
    savedAt: '2026-12-14T16:00:00.000Z',
  },
  createdAt: '',
  updatedAt: '',
})

const breakSlice = {
  showMessage: true,
  messageType: 'timer',
  customAbove: '',
  customText: 'Top 8',
  timerTarget: '2026-12-14T17:00:00.000Z',
  showTips: false,
}

describe('toSnapshot', () => {
  it('projects the room, its colors, its populated game and its break', () => {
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
        logo: null,
        boxes: null,
      },
      break: {
        ...breakSlice,
        texts: overlayTexts,
        tips: ['Tip one', 'Tip two'],
        mainLogo: null,
        marquee: [],
      },
    })
  })

  it('has no game when the relationship was not populated', () => {
    expect(toSnapshot(room(7), 'overlay').scoreboard.game).toBeNull()
  })

  it('never sends member data to overlays (0031)', () => {
    const json = JSON.stringify(toSnapshot(room(game), 'overlay'))
    expect(json).not.toContain('createdBy')
    expect(json).not.toContain('Ania')
    expect(json).not.toContain('saved')
  })

  it('gives the dashboard each tab as saved, with who saved it last', () => {
    const { dashboard } = toSnapshot(room(game), 'dashboard')
    expect(dashboard.break).toEqual({
      saved: breakSlice,
      lastSave: { by: 'Ania', at: '2026-12-14T16:00:00.000Z' },
    })
    expect(dashboard.scoreboard).toEqual({
      saved: {
        game: 7,
        logo: null,
        title: 'Top 8',
        p1Name: 'A',
        p2Name: '',
        p1Score: 1,
        p2Score: 2,
      },
      lastSave: null,
    })
  })

  it("gives the overlay the shown logo's versioned URL (L4)", () => {
    const shown = {
      ...room(game),
      liveScoreboard: { ...room(game).liveScoreboard, logo: logo(4, 'kusoge') },
    }
    expect(toSnapshot(shown, 'overlay').scoreboard.logo).toEqual({
      url: '/api/logos/file/kusoge.png?v=1797415200000',
    })
  })

  it("gives the break overlay the theme's main logo and marquee images, in order, with sizes", () => {
    const themed: Room = {
      ...room(game),
      mainLogo: image(4, 'logos'),
      marquee: [image(9, 'marquee-images', 800, 720), image(8, 'marquee-images')],
    }
    const { mainLogo, marquee } = toSnapshot(themed, 'overlay').break
    expect(mainLogo).toEqual({ url: `/api/logos/file/4.png${version}` })
    expect(marquee).toEqual([
      { url: `/api/marquee-images/file/9.png${version}`, width: 800, height: 720 },
      { url: `/api/marquee-images/file/8.png${version}`, width: 600, height: 1080 },
    ])
  })

  it('gives the scoreboard the three box images when the boxes are images (O2)', () => {
    const boxes = {
      p1Image: image(1, 'box-images'),
      p2Image: image(2, 'box-images'),
      titleImage: image(3, 'box-images'),
    }
    const withImages: Room = { ...room(game), boxes: { style: 'images', ...boxes } }
    expect(toSnapshot(withImages, 'overlay').scoreboard.boxes).toEqual({
      p1: { url: `/api/box-images/file/1.png${version}` },
      p2: { url: `/api/box-images/file/2.png${version}` },
      title: { url: `/api/box-images/file/3.png${version}` },
    })

    // Picks kept while the boxes are built in don't reach the overlay (issue 10, Decisions).
    const builtIn: Room = { ...room(game), boxes: { style: 'builtIn', ...boxes } }
    expect(toSnapshot(builtIn, 'overlay').scoreboard.boxes).toBeNull()
  })

  it('has no logo when the room shows "No logo"', () => {
    expect(toSnapshot(room(game), 'overlay').scoreboard.logo).toBeNull()
  })

  it('gives the dashboard the logo saved and the logos offered', () => {
    const offering = {
      ...room(game),
      roomSettings: {
        resolution: '1080' as const,
        logos: [logo(4, 'kusoge'), logo(5, 'bijatyki')],
      },
      liveScoreboard: { ...room(game).liveScoreboard, logo: logo(4, 'kusoge') },
    }
    // The offered list is members-only: an overlay gets only the shown logo (0031).
    expect(toSnapshot(offering, 'overlay')).not.toHaveProperty('dashboard')
    const { dashboard } = toSnapshot(offering, 'dashboard')
    expect(dashboard.scoreboard.saved.logo).toBe(4)
    expect(dashboard.logos).toEqual([
      { id: 4, name: 'kusoge', url: '/api/logos/file/kusoge.png?v=1797415200000' },
      { id: 5, name: 'bijatyki', url: '/api/logos/file/bijatyki.png?v=1797415200000' },
    ])
  })

  it("gives the dashboard each offered game's HUD layout and screenshot, for the preview (D2)", () => {
    const sf6: Game = {
      ...game,
      id: 8,
      name: 'Street Fighter 6',
      shortCode: 'sf6',
      screenshot: image(9, 'game-screenshots', 1920, 1080),
    }
    const offering = {
      ...room(game),
      roomSettings: { resolution: '1080' as const, games: [game, sf6] },
    }
    expect(toSnapshot(offering, 'dashboard').dashboard.games).toEqual([
      // A game saved before issue 09 can have no screenshot.
      { id: 7, name: 'Tekken 8', shortCode: 't8', hudLayout: game.hudLayout, screenshot: null },
      {
        id: 8,
        name: 'Street Fighter 6',
        shortCode: 'sf6',
        hudLayout: game.hudLayout,
        screenshot: { url: `/api/game-screenshots/file/9.png${version}` },
      },
    ])
  })

  it('starts a room that has never saved a break with the defaults', () => {
    const fresh = { ...room(game), liveBreak: {} as Room['liveBreak'] }
    expect(toSnapshot(fresh, 'overlay').break).toMatchObject({
      showMessage: true,
      messageType: 'default',
      customAbove: '',
      customText: '',
      timerTarget: null,
      showTips: true,
    })
  })
})
