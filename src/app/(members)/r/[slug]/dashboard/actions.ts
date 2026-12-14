'use server'

import { actingMember } from '@/access/session'
import type { ScoreboardDraft } from '@/dashboard/draft'
import { saveScoreboard } from '@/rooms/commands'

// A one-line adapter over the command (0038).
export async function saveScoreboardAction(slug: string, input: ScoreboardDraft) {
  return saveScoreboard(await actingMember(), slug, input)
}
