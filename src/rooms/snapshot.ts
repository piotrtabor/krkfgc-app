import { relationId } from '@/lib/relationId'
import type { BreakState } from '@/live-state/break'
import type { ScoreboardInput } from '@/live-state/scoreboard'
import type { Game, Room, User } from '@/payload-types'
import { getPayloadClient } from '@/lib/payload'
import type { ThemeColors } from '@/themes/colors'
import type { OverlayTexts } from '@/themes/texts'

export type Audience = 'overlay' | 'dashboard'

export type HudLayout = {
  playersTop: number
  playersGap: number
  titleTop: number
  logoTop: number
}

/**
 * Everything a feed sends about one room, in one message (0036).
 * The overlay audience never gets member data (0031).
 */
export type Snapshot = {
  slug: string
  colors: ThemeColors
  scoreboard: {
    title: string
    p1Name: string
    p2Name: string
    p1Score: number
    p2Score: number
    game: { name: string; shortCode: string; hudLayout: HudLayout } | null
  }
  break: BreakState & {
    texts: OverlayTexts
    tips: string[]
    /** Null until issue 09 adds Logos: the overlay draws the bundled logo. */
    mainLogo: { url: string } | null
    /** Empty until issue 09 adds MarqueeImages (issue 07, Decisions). */
    marquee: { url: string; width: number; height: number }[]
  }
}

/** Who saved a tab last, and when. Dashboard only (0009, 0031). */
export type LastSave = {
  /** The saver's display name, or "a removed member". */
  by: string
  /** ISO time; the saving tab knows its own saves by it. */
  at: string
}

/** One dashboard tab as saved, and who saved it last. */
export type SavedTab<T> = { saved: T; lastSave: LastSave | null }

/**
 * The members-only dashboard feed's message: the overlay's snapshot plus
 * what only the dashboard needs. Each saved tab is in the form its draft
 * starts from (the scoreboard's `game` is an id; the break's timer is its
 * target, which the tab turns into HH:MM).
 */
export type DashboardSnapshot = Snapshot & {
  dashboard: {
    scoreboard: SavedTab<ScoreboardInput>
    break: SavedTab<BreakState>
    games: { id: number; name: string; shortCode: string }[]
    titlePresets: string[]
  }
}

function lastSave(savedBy: number | User | null | undefined, savedAt: string | null | undefined) {
  if (!savedAt) return null
  // A deleted user's id is set to null by the foreign key.
  const user = savedBy && typeof savedBy === 'object' ? savedBy : null
  return { by: user?.displayName ?? 'a removed member', at: savedAt }
}

/**
 * Pure projection from a Room document (read with depth ≥ 1, so the game is
 * populated) to what a feed sends. Most snapshot tests go here.
 */
export function toSnapshot(room: Room, audience: 'overlay'): Snapshot
export function toSnapshot(room: Room, audience: 'dashboard'): DashboardSnapshot
export function toSnapshot(room: Room, audience: Audience): Snapshot | DashboardSnapshot
export function toSnapshot(room: Room, audience: Audience): Snapshot | DashboardSnapshot {
  const live = room.liveScoreboard
  const liveBreak = room.liveBreak
  const game = typeof live.game === 'object' ? (live.game as Game) : null

  const snapshot: Snapshot = {
    slug: room.slug,
    colors: { ...room.colors },
    scoreboard: {
      title: live.title ?? '',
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
    break: {
      // A room made before the break tab has no saved break yet.
      showMessage: liveBreak?.showMessage ?? true,
      messageType: liveBreak?.messageType ?? 'default',
      customAbove: liveBreak?.customAbove ?? '',
      customText: liveBreak?.customText ?? '',
      timerTarget: liveBreak?.timerTarget ?? null,
      showTips: liveBreak?.showTips ?? true,
      texts: { ...room.overlayTexts },
      tips: (room.tips ?? []).map((tip) => tip.text),
      mainLogo: null,
      marquee: [],
    },
  }
  if (audience === 'overlay') return snapshot
  const {
    texts: _texts,
    tips: _tips,
    mainLogo: _logo,
    marquee: _marquee,
    ...savedBreak
  } = snapshot.break

  const { title, p1Name, p2Name, p1Score, p2Score } = snapshot.scoreboard
  return {
    ...snapshot,
    dashboard: {
      scoreboard: {
        saved: { game: relationId(live.game), title, p1Name, p2Name, p1Score, p2Score },
        lastSave: lastSave(live.savedBy, live.savedAt),
      },
      break: {
        saved: savedBreak,
        lastSave: lastSave(room.liveBreak?.savedBy, room.liveBreak?.savedAt),
      },
      games: (room.roomSettings?.games ?? [])
        .filter((item): item is Game => typeof item === 'object')
        .map(({ id, name, shortCode }) => ({ id, name, shortCode })),
      titlePresets: (room.roomSettings?.titlePresets ?? []).map((preset) => preset.text),
    },
  }
}

/** One read of the room with its related items, then the projection. */
export async function loadSnapshot(slug: string, audience: 'overlay'): Promise<Snapshot | null>
export async function loadSnapshot(
  slug: string,
  audience: 'dashboard',
): Promise<DashboardSnapshot | null>
export async function loadSnapshot(
  slug: string,
  audience: Audience,
): Promise<Snapshot | DashboardSnapshot | null>
export async function loadSnapshot(
  slug: string,
  audience: Audience,
): Promise<Snapshot | DashboardSnapshot | null> {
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
