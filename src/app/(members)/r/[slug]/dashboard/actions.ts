'use server'

import { actingMember } from '@/access/session'
import { type CommandResult, saveScoreboard } from '@/rooms/commands'
import type { ScoreboardInput } from '@/live-state/scoreboard'

// A one-line adapter over the command (0038).
export async function saveScoreboardAction(
  slug: string,
  input: ScoreboardInput,
): Promise<CommandResult> {
  return saveScoreboard(await actingMember(), slug, input)
}
