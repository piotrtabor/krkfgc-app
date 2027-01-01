import { z } from 'zod'

const PlayerName = z.string().trim().max(64, 'Names are at most 64 characters')
/** The highest score a save accepts. */
export const MAX_SCORE = 999
const Score = z
  .number({ error: 'A score must be a number' })
  .int('A score must be a whole number')
  .min(0, 'A score cannot be negative')
  .max(MAX_SCORE, `A score is at most ${MAX_SCORE}`)

/**
 * What a member saves from the scoreboard tab. `game` is a Games id; `logo`
 * is a Logos id, or null for "No logo" (issue 09, Decisions).
 */
export const ScoreboardInput = z.object({
  game: z.number({ error: 'Pick a game' }).int().positive(),
  logo: z.number().int().positive().nullable(),
  title: z.string().trim().max(64, 'A title is at most 64 characters'),
  p1Name: PlayerName,
  p2Name: PlayerName,
  p1Score: Score,
  p2Score: Score,
})
export type ScoreboardInput = z.infer<typeof ScoreboardInput>
