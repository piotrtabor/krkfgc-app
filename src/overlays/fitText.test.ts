// cspell:ignore Warboss Dakka Łukasz Ślązak Lukasz Slazak
import { describe, expect, it } from 'vitest'

import { DINISH_WIDTHS } from './dinishWidths'
import { fitFontSize } from './fitText'

const box = { maxWidth: 340, base: 26, min: 16 }

describe('fitFontSize', () => {
  it('keeps the base size when the text fits', () => {
    expect(fitFontSize('Daigo', box)).toBe(26)
    expect(fitFontSize('', box)).toBe(26)
  })

  it('shrinks a long name to fill the box', () => {
    const name = 'Odyssey of Combat | WarbossDakkaRush (L)'
    const size = fitFontSize(name, box)
    const em = [...name].reduce((sum, char) => sum + DINISH_WIDTHS[char], 0)
    expect(size).toBeLessThan(26)
    expect(size).toBeGreaterThan(16)
    // That the table matches the browser is the e2e test's job (names.e2e).
    expect(size * em).toBeCloseTo(340, 6)
  })

  it('stops at the floor, where the overlay ellipsis takes over', () => {
    expect(fitFontSize('W'.repeat(64), box)).toBe(16)
  })

  it('counts Polish letters like their base letters', () => {
    expect(fitFontSize('Łukasz Ślązak'.repeat(3), box)).toBe(
      fitFontSize('Lukasz Slazak'.repeat(3), box),
    )
  })

  it('treats characters missing from the table as wide, so they never spill', () => {
    const unknown = fitFontSize('日本語'.repeat(10), box)
    const latin = fitFontSize('abc'.repeat(10), box)
    expect(unknown).toBeLessThan(latin)
  })
})
