import type { Game, Room } from '@/payload-types'
import { getPayloadClient } from '@/lib/payload'
import type { ThemeColours } from '@/themes/colours'

export type Audience = 'overlay' | 'dashboard'

export type HudLayout = {
  playersTop: number
  playersGap: number
  titleTop: number
  logoTop: number
}

/**
 * Everything a feed sends about one room, in one message (0036).
 * The overlay audience never gets member data (0031); slice 01 has none yet,
 * and the dashboard-only fields arrive with the dashboard feed in issue 05.
 */
export type Snapshot = {
  slug: string
  colours: ThemeColours
  scoreboard: {
    p1Name: string
    p2Name: string
    p1Score: number
    p2Score: number
    game: { name: string; shortCode: string; hudLayout: HudLayout } | null
  }
}

/**
 * Pure projection from a Room document (read with depth ≥ 1, so the game is
 * populated) to what a feed sends. Most snapshot tests go here.
 */
export function toSnapshot(room: Room, _audience: Audience): Snapshot {
  const live = room.liveScoreboard
  const game = typeof live.game === 'object' ? (live.game as Game) : null

  return {
    slug: room.slug,
    colours: { ...room.colours },
    scoreboard: {
      p1Name: live.p1Name ?? '',
      p2Name: live.p2Name ?? '',
      p1Score: live.p1Score,
      p2Score: live.p2Score,
      game: game
        ? {
            name: game.name,
            shortCode: game.shortCode,
            hudLayout: { ...game.hudLayout },
          }
        : null,
    },
  }
}

/** One read of the room with its related items, then the projection. */
export async function loadSnapshot(slug: string, audience: Audience): Promise<Snapshot | null> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'rooms',
    where: { slug: { equals: slug } },
    depth: 1,
    limit: 1,
    overrideAccess: true,
  })
  return docs[0] ? toSnapshot(docs[0], audience) : null
}
