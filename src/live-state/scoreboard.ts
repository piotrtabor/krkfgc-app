import { z } from 'zod'

const PlayerName = z.string().trim().max(64, 'Names are at most 64 characters')
const Score = z
  .number({ error: 'A score must be a number' })
  .int('A score must be a whole number')
  .min(0, 'A score cannot be negative')
  .max(999, 'A score is at most 999')

/**
 * What a member saves from the scoreboard tab. Slice 01 has names and scores;
 * game, title and scoreboard logo join in issue 05.
 */
export const ScoreboardInput = z.object({
  p1Name: PlayerName,
  p2Name: PlayerName,
  p1Score: Score,
  p2Score: Score,
})
export type ScoreboardInput = z.infer<typeof ScoreboardInput>

export const defaultScoreboard: ScoreboardInput = {
  p1Name: '',
  p2Name: '',
  p1Score: 0,
  p2Score: 0,
}
