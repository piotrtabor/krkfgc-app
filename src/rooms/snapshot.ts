import { relationId } from '@/lib/relationId'
import { type BreakState, breakStateKeys, DEFAULT_BREAK } from '@/live-state/break'
import type { ScoreboardInput } from '@/live-state/scoreboard'
import type { PayloadRequest } from 'payload'

import { assetUrl } from '@/collections/library/assetUrl'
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
    /** Null: "No logo", and the overlay draws none (issue 09, Decisions). */
    logo: { url: string } | null
    /** Null: the built-in boxes in the theme's colors (0021). */
    boxes: { p1: { url: string }; p2: { url: string }; title: { url: string } } | null
  }
  break: BreakState & {
    texts: OverlayTexts
    tips: string[]
    /** Null: the overlay draws the bundled KRK FGC logo (issue 10, Decisions). */
    mainLogo: { url: string } | null
    /** Empty in a room no one has customized yet: a black base (issue 10, Decisions). */
    marquee: { url: string; width: number; height: number }[]
  }
}

/** A game the scoreboard tab offers, with what the desktop preview draws it with (D2). */
export type OfferedGame = NonNullable<Snapshot['scoreboard']['game']> & {
  id: number
  /** Null for a game saved before issue 09, which may have none. */
  screenshot: { url: string } | null
}

/** A logo the scoreboard tab offers, with its versioned URL for the dropdown's image. */
export type OfferedLogo = { id: number; name: string; url: string }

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
    /** The offered games; the desktop preview draws the draft's (D2). */
    games: OfferedGame[]
    logos: OfferedLogo[]
    titlePresets: string[]
  }
}

/** An upload a depth-1 read populated, as opposed to a bare id or nothing. */
const isPopulated = <T extends { url?: string | null }>(
  item: number | T | null | undefined,
): item is T & { url: string } => typeof item === 'object' && item !== null && Boolean(item.url)

/** A populated upload's versioned URL (L4), or null. */
function versioned(item: number | { url?: string | null; updatedAt: string } | null | undefined) {
  return isPopulated(item) ? { url: assetUrl(item) } : null
}

/** The three box images, or null for the built-in boxes (0021). */
function boxImages(boxes: Room['boxes']): Snapshot['scoreboard']['boxes'] {
  if (boxes.style !== 'images') return null
  const p1 = versioned(boxes.p1Image)
  const p2 = versioned(boxes.p2Image)
  const title = versioned(boxes.titleImage)
  // Only a save checks for all three (`ThemeValues`); a deleted image's
  // column is set to null, and a part-image scoreboard would be wrong.
  return p1 && p2 && title ? { p1, p2, title } : null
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
  // Payload types a group's fields as nullable; the defaults stand in for null.
  const savedBreak = Object.fromEntries(
    breakStateKeys.map((key) => [key, room.liveBreak?.[key] ?? DEFAULT_BREAK[key]]),
  ) as BreakState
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
      logo: versioned(live.logo),
      boxes: boxImages(room.boxes),
    },
    break: {
      ...savedBreak,
      texts: { ...room.overlayTexts },
      tips: (room.tips ?? []).map((tip) => tip.text),
      mainLogo: versioned(room.mainLogo),
      marquee: (room.marquee ?? []).filter(isPopulated).map((image) => ({
        url: assetUrl(image),
        width: image.width ?? 0,
        height: image.height ?? 0,
      })),
    },
  }
  if (audience === 'overlay') return snapshot

  const { title, p1Name, p2Name, p1Score, p2Score } = snapshot.scoreboard
  return {
    ...snapshot,
    dashboard: {
      scoreboard: {
        saved: {
          game: relationId(live.game),
          logo: live.logo ? relationId(live.logo) : null,
          title,
          p1Name,
          p2Name,
          p1Score,
          p2Score,
        },
        lastSave: lastSave(live.savedBy, live.savedAt),
      },
      break: {
        saved: savedBreak,
        lastSave: lastSave(room.liveBreak?.savedBy, room.liveBreak?.savedAt),
      },
      games: (room.roomSettings?.games ?? [])
        .filter((item): item is Game => typeof item === 'object')
        .map(({ id, name, shortCode, hudLayout, screenshot }) => ({
          id,
          name,
          shortCode,
          hudLayout: { ...hudLayout },
          screenshot: versioned(screenshot),
        })),
      logos: (room.roomSettings?.logos ?? [])
        .filter(isPopulated)
        .map(({ id, name, url, updatedAt }) => ({ id, name, url: assetUrl({ url, updatedAt }) })),
      titlePresets: (room.roomSettings?.titlePresets ?? []).map((preset) => preset.text),
    },
  }
}

/** One read of the room with its related items, then the projection. */
export async function loadSnapshot(
  slug: string,
  audience: 'overlay',
  req?: PayloadRequest,
): Promise<Snapshot | null>
export async function loadSnapshot(
  slug: string,
  audience: 'dashboard',
  req?: PayloadRequest,
): Promise<DashboardSnapshot | null>
export async function loadSnapshot(
  slug: string,
  audience: Audience,
  req?: PayloadRequest,
): Promise<Snapshot | DashboardSnapshot | null>
/**
 * `req` reads inside that request's transaction, so a hook sees the change
 * it runs for before the commit (issue 09, Decisions).
 */
export async function loadSnapshot(
  slug: string,
  audience: Audience,
  req?: PayloadRequest,
): Promise<Snapshot | DashboardSnapshot | null> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'rooms',
    where: { slug: { equals: slug } },
    // The dashboard's games carry their screenshots, one link further (issue
    // 06, Decisions); overlays don't need them.
    depth: audience === 'dashboard' ? 2 : 1,
    limit: 1,
    overrideAccess: true,
    req,
  })
  return docs[0] ? toSnapshot(docs[0], audience) : null
}
