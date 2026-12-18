import { describe, expect, it } from 'vitest'

import { ThemeValues } from './values'

const valid = {
  colors: {
    boxFillCenter: '#111111',
    boxFillMiddle: '#222222',
    boxFillEdge: '#333333',
    boxFrameCenter: '#444444',
    boxFrameMiddle: '#555555',
    boxFrameEdge: '#666666',
    titleBoxTop: '#777777',
    titleBoxBottom: '#888888',
    text: '#ffffff',
    breakGradientTop: '#1e75bb',
    breakGradientBottom: '#000000',
  },
  overlayTexts: {
    defaultMessage: 'Zaraz wracamy!',
    timerPrefix: 'Stream rozpocznie się za',
    tipsHeading: 'Czy wiesz, że...',
    footer: 'krkfgc.pl',
  },
  tips: ['Blocking is free.'],
  mainLogo: null,
  marquee: [7],
  boxes: { style: 'builtIn', p1Image: null, p2Image: null, titleImage: null },
}

const firstError = (value: unknown) => {
  const result = ThemeValues.safeParse(value)
  return result.success ? null : result.error.issues[0]
}

describe('ThemeValues', () => {
  it('accepts a theme with built-in boxes and no main logo (issue 10, Decisions)', () => {
    expect(ThemeValues.safeParse(valid).success).toBe(true)
  })

  it('refuses a color that carries CSS, with the hex message (0021)', () => {
    const issue = firstError({
      ...valid,
      colors: { ...valid.colors, breakGradientTop: 'red; background:url(x)' },
    })
    expect(issue?.path).toEqual(['colors', 'breakGradientTop'])
    expect(issue?.message).toBe('Use a hex color like #1e75bb')
  })

  it('needs at least one marquee image (C1)', () => {
    const issue = firstError({ ...valid, marquee: [] })
    expect(issue?.path).toEqual(['marquee'])
    expect(issue?.message).toBe('Pick at least one marquee image')
  })

  it('keeps box image picks while the boxes are built in (issue 10, Decisions)', () => {
    const parsed = ThemeValues.parse({
      ...valid,
      boxes: { style: 'builtIn', p1Image: 1, p2Image: null, titleImage: 3 },
    })
    expect(parsed.boxes).toEqual({ style: 'builtIn', p1Image: 1, p2Image: null, titleImage: 3 })
  })

  it('needs all three box images when the boxes are images (O2)', () => {
    const issue = firstError({
      ...valid,
      boxes: { style: 'images', p1Image: 1, p2Image: 2, titleImage: null },
    })
    expect(issue?.path).toEqual(['boxes', 'titleImage'])
    expect(issue?.message).toBe('Pick a title box image')
  })

  it('accepts three box images', () => {
    const result = ThemeValues.safeParse({
      ...valid,
      boxes: { style: 'images', p1Image: 1, p2Image: 2, titleImage: 3 },
    })
    expect(result.success).toBe(true)
  })

  it('refuses an empty tip', () => {
    const issue = firstError({ ...valid, tips: ['  '] })
    expect(issue?.path).toEqual(['tips', 0])
    expect(issue?.message).toBe('A tip cannot be empty')
  })
})
