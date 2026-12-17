import { describe, expect, it } from 'vitest'

import { ScoreboardInput } from './scoreboard'

const valid = {
  game: 3,
  logo: 5,
  title: 'Grand Finals',
  p1Name: 'Daigo',
  p2Name: 'Justin',
  p1Score: 2,
  p2Score: 0,
}

describe('ScoreboardInput', () => {
  it('accepts a game, a title, names and scores, trimming the text', () => {
    expect(
      ScoreboardInput.parse({ ...valid, title: ' Grand Finals ', p1Name: '  Daigo ' }),
    ).toEqual(valid)
  })

  it('accepts "No logo" (null)', () => {
    expect(ScoreboardInput.parse({ ...valid, logo: null })).toEqual({ ...valid, logo: null })
  })

  it('accepts empty names and title', () => {
    const empty = { ...valid, title: '', p1Name: '', p2Name: '' }
    expect(ScoreboardInput.parse(empty)).toEqual(empty)
  })

  it.each([
    ['a negative score', { p1Score: -1 }, 'A score cannot be negative'],
    ['a fractional score', { p1Score: 1.5 }, 'A score must be a whole number'],
    ['a cleared score field (null)', { p2Score: null }, 'A score must be a number'],
    ['a score as text', { p2Score: '3' }, 'A score must be a number'],
    ['a name over 64 characters', { p1Name: 'x'.repeat(65) }, 'Names are at most 64 characters'],
    ['a title over 64 characters', { title: 'x'.repeat(65) }, 'A title is at most 64 characters'],
    ['no game', { game: undefined }, 'Pick a game'],
  ])('rejects %s', (_label, change, message) => {
    const result = ScoreboardInput.safeParse({ ...valid, ...change })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe(message)
  })
})
