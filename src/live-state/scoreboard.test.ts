import { describe, expect, it } from 'vitest'

import { defaultScoreboard, ScoreboardInput } from './scoreboard'

describe('ScoreboardInput', () => {
  it('accepts names and scores, trimming names', () => {
    expect(
      ScoreboardInput.parse({ p1Name: '  Daigo ', p2Name: 'Justin', p1Score: 2, p2Score: 0 }),
    ).toEqual({ p1Name: 'Daigo', p2Name: 'Justin', p1Score: 2, p2Score: 0 })
  })

  it('accepts the defaults', () => {
    expect(ScoreboardInput.parse(defaultScoreboard)).toEqual(defaultScoreboard)
  })

  it.each([
    ['a negative score', { p1Score: -1 }],
    ['a fractional score', { p1Score: 1.5 }],
    ['an empty score field (NaN)', { p2Score: Number.NaN }],
    ['a score as text', { p2Score: '3' }],
    ['a name over 64 characters', { p1Name: 'x'.repeat(65) }],
  ])('rejects %s', (_label, change) => {
    expect(ScoreboardInput.safeParse({ ...defaultScoreboard, ...change }).success).toBe(false)
  })
})
