'use server'

import { actingMember } from '@/access/session'
import type { ScoreboardDraft } from '@/dashboard/draft'
import type { BreakInput } from '@/live-state/break'
import { saveBreak, saveScoreboard } from '@/rooms/commands'

// One-line adapters over the commands (0038).
export async function saveScoreboardAction(slug: string, input: ScoreboardDraft) {
  return saveScoreboard(await actingMember(), slug, input)
}

export async function saveBreakAction(slug: string, input: BreakInput) {
  return saveBreak(await actingMember(), slug, input)
}
