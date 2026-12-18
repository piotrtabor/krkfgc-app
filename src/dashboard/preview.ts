import type { DashboardSnapshot, Snapshot } from '@/rooms/snapshot'

import type { ScoreboardDraft } from './draft'

/**
 * What the desktop preview draws (D2): the room's snapshot with the
 * scoreboard as the draft has it, so the boxes move to the draft game's HUD
 * layout before Save. The game and logo come from the offered lists, which
 * hold every choice the dropdowns allow.
 */
export function previewSnapshot(
  room: DashboardSnapshot,
  draft: ScoreboardDraft,
): { overlay: Snapshot; screenshot: string | null } {
  const offered = room.dashboard.games.find(({ id }) => id === draft.game)
  const logo = room.dashboard.logos.find(({ id }) => id === draft.logo)
  return {
    overlay: {
      ...room,
      scoreboard: {
        ...room.scoreboard,
        title: draft.title,
        p1Name: draft.p1Name,
        p2Name: draft.p2Name,
        // A cleared score can't be saved; its input shows it empty.
        p1Score: draft.p1Score ?? 0,
        p2Score: draft.p2Score ?? 0,
        game: offered
          ? { name: offered.name, shortCode: offered.shortCode, hudLayout: offered.hudLayout }
          : null,
        logo: logo ? { url: logo.url } : null,
      },
    },
    screenshot: offered?.screenshot?.url ?? null,
  }
}
