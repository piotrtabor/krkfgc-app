// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { Snapshot } from '@/rooms/snapshot'

import { ScoreboardOverlay } from './ScoreboardOverlay'

afterEach(cleanup)

const snapshot = (
  logo: Snapshot['scoreboard']['logo'],
  boxes: Snapshot['scoreboard']['boxes'] = null,
): Snapshot => ({
  slug: 'stacja-1',
  colors: {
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
  },
  scoreboard: {
    title: '',
    p1Name: 'A',
    p2Name: 'B',
    p1Score: 0,
    p2Score: 0,
    game: {
      name: 'Tekken 8',
      shortCode: 't8',
      hudLayout: { playersTop: 14, playersGap: 580, titleTop: 0, logoTop: 900 },
    },
    logo,
    boxes,
  },
  break: {
    showMessage: true,
    messageType: 'default',
    customAbove: '',
    customText: '',
    timerTarget: null,
    showTips: true,
    texts: { defaultMessage: '', timerPrefix: '', tipsHeading: '', footer: '' },
    tips: [],
    mainLogo: null,
    marquee: [],
  },
})

describe('ScoreboardOverlay', () => {
  it("draws the logo in a 120×136 box at the game's logoTop (L4)", () => {
    render(<ScoreboardOverlay snapshot={snapshot({ url: '/api/logos/file/k.png?v=1' })} />)

    const image = screen.getByTestId('scoreboard-logo')
    expect(image.getAttribute('src')).toBe('/api/logos/file/k.png?v=1')
    const box = image.parentElement!
    expect(box.style).toMatchObject({ top: '900px', width: '120px', height: '136px' })
  })

  it('draws no logo for "No logo"', () => {
    render(<ScoreboardOverlay snapshot={snapshot(null)} />)

    expect(screen.queryByTestId('scoreboard-logo')).toBeNull()
  })

  it('draws the built-in boxes in the theme colors when the room has no box images (0021)', () => {
    const { container } = render(<ScoreboardOverlay snapshot={snapshot(null)} />)

    expect(screen.queryByTestId('p1-box-image')).toBeNull()
    const stops = [...container.querySelectorAll('stop')].map((stop) =>
      stop.getAttribute('stop-color'),
    )
    expect(stops).toContain('#000001')
    expect(stops).toContain('#000007')
  })

  it('draws the three box images instead, centered in the boxes, with names on top (O2)', () => {
    const boxes = {
      p1: { url: '/api/box-images/file/p1.svg?v=1' },
      p2: { url: '/api/box-images/file/p2.svg?v=1' },
      title: { url: '/api/box-images/file/title.svg?v=1' },
    }
    const { container } = render(<ScoreboardOverlay snapshot={snapshot(null, boxes)} />)

    for (const [part, url] of Object.entries(boxes)) {
      const image = screen.getByTestId(`${part}-box-image`)
      expect(image.getAttribute('src')).toBe(url.url)
      // `contain`: an image of another shape is never stretched (issue 10, Decisions).
      expect(image.style).toMatchObject({ objectFit: 'contain', width: '100%', height: '100%' })
    }
    expect(container.querySelectorAll('stop')).toHaveLength(0)
    expect(screen.getByText('A')).toBeTruthy()
  })
})
