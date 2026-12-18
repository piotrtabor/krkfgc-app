// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { replaceEqualDeep } from '@/realtime/replaceEqualDeep'
import type { Snapshot } from '@/rooms/snapshot'

import { BreakOverlay, CLOCK_TICK_MS } from './BreakOverlay'

afterEach(cleanup)

const T0 = new Date('2026-12-14T16:00:00.000Z').getTime()

const snapshot = (): Snapshot => ({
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
    breakGradientTop: '#c10007',
    breakGradientBottom: '#0084d1',
  },
  scoreboard: {
    title: '',
    p1Name: 'A',
    p2Name: 'B',
    p1Score: 0,
    p2Score: 0,
    game: null,
    logo: null,
    boxes: null,
  },
  break: {
    showMessage: true,
    messageType: 'default',
    customAbove: '',
    customText: '',
    timerTarget: null,
    showTips: true,
    texts: {
      defaultMessage: 'Zaraz wracamy!',
      timerPrefix: 'Stream rozpocznie się za',
      tipsHeading: 'Czy wiesz, że...',
      footer: 'krkfgc.pl',
    },
    tips: ['Tip one', 'Tip two', 'Tip three'],
    mainLogo: null,
    marquee: [
      { url: '/marquee/1.png', width: 1400, height: 1080 },
      { url: '/marquee/2.png', width: 700, height: 540 },
    ],
  },
})

const withBreak = (change: Partial<Snapshot['break']>): Snapshot => {
  const base = snapshot()
  return { ...base, break: { ...base.break, ...change } }
}

const activeTip = () =>
  screen.getAllByTestId('tip').find((tip) => tip.style.opacity === '1')?.textContent

describe('BreakOverlay', () => {
  it('a score-only change keeps the marquee and the tips (0036)', () => {
    const first = snapshot()
    const { rerender } = render(<BreakOverlay snapshot={first} serverNow={T0} />)
    const marquee = screen.getByTestId('marquee')
    const strip = marquee.firstElementChild
    const tips = screen.getAllByTestId('tip')

    const scored = snapshot()
    scored.scoreboard.p1Score = 1
    rerender(<BreakOverlay snapshot={replaceEqualDeep(first, scored)} serverNow={T0 + 1000} />)

    // The same DOM nodes: nothing remounted, so the CSS animation and the
    // tip cross-fade carry on.
    expect(screen.getByTestId('marquee')).toBe(marquee)
    expect(screen.getByTestId('marquee').firstElementChild).toBe(strip)
    expect(screen.getAllByTestId('tip')).toEqual(tips)
  })

  it('repeats the marquee images to fill the width, scaled to the full height', () => {
    render(<BreakOverlay snapshot={snapshot()} serverNow={T0} />)
    const images = screen.getByTestId('marquee').querySelectorAll('img')
    // One set is 1400 + 1400 = 2800 px wide at 1080 px high: two sets cover
    // 1920 px at every point of the scroll.
    expect(images).toHaveLength(4)
    expect([...images].map((img) => img.getAttribute('src'))).toEqual([
      '/marquee/1.png',
      '/marquee/2.png',
      '/marquee/1.png',
      '/marquee/2.png',
    ])
  })

  it('draws no marquee images when the theme has none', () => {
    render(<BreakOverlay snapshot={withBreak({ marquee: [] })} serverNow={T0} />)
    expect(screen.getByTestId('marquee').querySelectorAll('img')).toHaveLength(0)
  })

  it('shows the next tip every 20 s of server time, starting again after the last', () => {
    const tipsAt = (offsetS: number) => {
      cleanup()
      // T0 is a whole multiple of 20 s, so it shows the first tip.
      render(<BreakOverlay snapshot={snapshot()} serverNow={T0 + offsetS * 1000} />)
      return activeTip()
    }
    expect(tipsAt(0)).toBe('Tip one')
    expect(tipsAt(19)).toBe('Tip one')
    expect(tipsAt(20)).toBe('Tip two')
    expect(tipsAt(40)).toBe('Tip three')
    expect(tipsAt(60)).toBe('Tip one')
  })

  it('cross-fades the tips with an opacity transition', () => {
    render(<BreakOverlay snapshot={snapshot()} serverNow={T0} />)
    for (const tip of screen.getAllByTestId('tip')) {
      expect(tip.style.transition).toContain('opacity')
    }
  })

  it('shows the tips heading, and no tips when they are switched off', () => {
    const { rerender } = render(<BreakOverlay snapshot={snapshot()} serverNow={T0} />)
    expect(screen.getByText('Czy wiesz, że...')).toBeTruthy()
    rerender(<BreakOverlay snapshot={withBreak({ showTips: false })} serverNow={T0} />)
    expect(screen.queryByText('Czy wiesz, że...')).toBeNull()
    expect(screen.queryAllByTestId('tip')).toHaveLength(0)
  })

  it('hides the tips heading when the room has no tips', () => {
    render(<BreakOverlay snapshot={withBreak({ tips: [] })} serverNow={T0} />)
    expect(screen.queryByText('Czy wiesz, że...')).toBeNull()
  })

  it('shows every second of the countdown once, on a clock that jitters by a few ms', () => {
    const timer = withBreak({ messageType: 'timer', timerTarget: '2026-12-14T16:00:10.000Z' })
    const shown: string[] = []
    // The worst phase: ticks land 1 ms before each whole second, then late by 0–5 ms.
    for (let tick = 0; T0 + 999 + tick * CLOCK_TICK_MS < T0 + 6000; tick++) {
      cleanup()
      const at = T0 + 999 + tick * CLOCK_TICK_MS + (tick % 2) * 5
      render(<BreakOverlay snapshot={timer} serverNow={at} />)
      const text = screen.getByTestId('break-message').textContent!
      if (shown.at(-1) !== text) shown.push(text)
    }
    expect(shown).toEqual(['0:00:10', '0:00:09', '0:00:08', '0:00:07', '0:00:06', '0:00:05'])
  })

  it("shows the theme's default message, or a custom one with its line above", () => {
    const { rerender } = render(<BreakOverlay snapshot={snapshot()} serverNow={T0} />)
    expect(screen.getByTestId('break-message').textContent).toBe('Zaraz wracamy!')

    const custom = withBreak({ messageType: 'custom', customAbove: 'Next up', customText: 'Top 8' })
    rerender(<BreakOverlay snapshot={custom} serverNow={T0} />)
    expect(screen.getByTestId('break-message').textContent).toBe('Top 8')
    expect(screen.getByText('Next up')).toBeTruthy()
  })

  it('hides the message when it is switched off', () => {
    render(<BreakOverlay snapshot={withBreak({ showMessage: false })} serverNow={T0} />)
    expect(screen.queryByTestId('break-message')).toBeNull()
  })

  it('counts down to the timer on the server clock, with the timer line above', () => {
    const timer = withBreak({ messageType: 'timer', timerTarget: '2026-12-14T17:01:05.000Z' })
    render(<BreakOverlay snapshot={timer} serverNow={T0} />)
    expect(screen.getByTestId('break-message').textContent).toBe('1:01:05')
    expect(screen.getByText('Stream rozpocznie się za')).toBeTruthy()
  })

  it('falls back to the default message at zero', () => {
    const timer = withBreak({ messageType: 'timer', timerTarget: new Date(T0).toISOString() })
    render(<BreakOverlay snapshot={timer} serverNow={T0} />)
    expect(screen.getByTestId('break-message').textContent).toBe('Zaraz wracamy!')
    expect(screen.queryByText('Stream rozpocznie się za')).toBeNull()
  })

  it('shows the footer text and the main logo', () => {
    render(<BreakOverlay snapshot={snapshot()} serverNow={T0} />)
    expect(screen.getByText('krkfgc.pl')).toBeTruthy()
    expect(screen.getByAltText('Main logo')).toBeTruthy()
  })
})
