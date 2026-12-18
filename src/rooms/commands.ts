import { ValidationError } from 'payload'
import { z } from 'zod'

import type { Actor } from '@/access/actor'
import { getPayloadClient } from '@/lib/payload'
import { relationId, relationIdOrNull } from '@/lib/relationId'
import { rateLimit } from '@/limits'
import { BreakInput, type BreakState, DEFAULT_BREAK, toBreakState } from '@/live-state/break'
import { ScoreboardInput } from '@/live-state/scoreboard'
import { notifyRoomsChanged } from '@/realtime/broadcast'
import { ThemeName, themeValuesFromDoc, ThemeValues } from '@/themes/values'

import type { Theme } from '@/payload-types'

import { CustomizationInput } from './customization'
import { withRoomLock } from './lock'
import { DEFAULT_RESOLUTION } from './resolution'
import {
  canDeleteRoom,
  CreateRoomInput,
  DEFAULT_THEME_NAME,
  DEFAULT_TITLE_PRESETS,
  RenameRoomInput,
  RoomRef,
} from './rules'

/**
 * Room commands: the only way to change a room (0038). Each one checks the
 * actor and the input, saves through Payload's Local API, and only then
 * notifies the room's feeds (0028). Errors are values, not exceptions, so
 * the UI can show them without try/catch.
 */

export type CommandError =
  | 'unauthenticated'
  | 'invalid'
  | 'not-found'
  | 'slug-taken'
  | 'name-taken'
  | 'no-theme'
  | 'no-game'
  | 'rate-limited'
  | 'forbidden'

export type CommandResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; error: CommandError; details?: Record<string, string>; retryAfterS?: number }

/**
 * Turns zod issues into `{ field: message }` for the form. With `deep`, a
 * field is its whole dotted path (`colors.text`), for nested forms.
 */
function fieldErrors(issues: { path: PropertyKey[]; message: string }[], { deep = false } = {}) {
  const details: Record<string, string> = {}
  for (const issue of issues) {
    const path = deep ? issue.path.map(String).join('.') : String(issue.path[0] ?? '')
    const field = path || 'form'
    details[field] ??= issue.message
  }
  return details
}

export async function createRoom(
  actor: Actor | null,
  input: unknown,
): Promise<CommandResult<{ slug: string }>> {
  if (!actor) return { ok: false, error: 'unauthenticated' }
  const parsed = CreateRoomInput.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'invalid', details: fieldErrors(parsed.error.issues) }
  }
  const { name, slug, themeName = DEFAULT_THEME_NAME } = parsed.data
  const payload = await getPayloadClient()

  const existing = await payload.count({
    collection: 'rooms',
    where: { slug: { equals: slug } },
    overrideAccess: true,
  })
  if (existing.totalDocs > 0) {
    return { ok: false, error: 'slug-taken', details: { slug: 'This slug is already used' } }
  }

  const theme = (
    await payload.find({
      collection: 'themes',
      where: { name: { equals: themeName } },
      limit: 1,
      overrideAccess: true,
    })
  ).docs[0]
  if (!theme) return { ok: false, error: 'no-theme', details: { themeName } }

  // A new room offers every game and starts on the first seeded one.
  const games = (
    await payload.find({
      collection: 'games',
      sort: 'createdAt',
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
  ).docs
  const game = games[0]
  if (!game) return { ok: false, error: 'no-game' }
  // Every logo too, starting on the oldest as for games, so the seed's order
  // picks it; an empty library means "No logo" (issue 09, Decisions).
  const logos = (
    await payload.find({
      collection: 'logos',
      sort: 'createdAt',
      pagination: false,
      depth: 0,
      select: {},
      overrideAccess: true,
    })
  ).docs

  try {
    await payload.create({
      collection: 'rooms',
      overrideAccess: true,
      data: {
        slug,
        name,
        createdBy: actor.userId,
        themeName: theme.name,
        colors: { ...theme.colors },
        overlayTexts: { ...theme.overlayTexts },
        tips: (theme.tips ?? []).map(({ text }) => ({ text })),
        ...themeImages(theme),
        roomSettings: {
          resolution: DEFAULT_RESOLUTION,
          games: games.map(({ id }) => id),
          logos: logos.map(({ id }) => id),
          titlePresets: DEFAULT_TITLE_PRESETS.map((text) => ({ text })),
        },
        liveScoreboard: {
          game: game.id,
          logo: logos[0]?.id ?? null,
          title: '',
          p1Name: '',
          p2Name: '',
          p1Score: 0,
          p2Score: 0,
        },
        liveBreak: DEFAULT_BREAK,
      },
    })
  } catch (error) {
    // Two members picking the same slug at the same moment: the unique
    // index catches the one the count above missed.
    const again = await payload.count({
      collection: 'rooms',
      where: { slug: { equals: slug } },
      overrideAccess: true,
    })
    if (again.totalDocs > 0) {
      return { ok: false, error: 'slug-taken', details: { slug: 'This slug is already used' } }
    }
    throw error
  }

  // Overlays already waiting on this slug start drawing (0048).
  await notifyRoomsChanged([slug])
  return { ok: true, slug }
}

export type LoadThemeResult = CommandResult<{
  themeName: string
  values: ReturnType<typeof themeValuesFromDoc>
}>

/**
 * A theme's values for the customize page's draft (C5). A read: the page's
 * Save writes them, so a load never restyles a live stream by itself
 * (issue 11, Decisions).
 */
export async function loadTheme(
  actor: Actor | null,
  input: { name: string },
): Promise<LoadThemeResult> {
  if (!actor) return { ok: false, error: 'unauthenticated' }
  const payload = await getPayloadClient()
  const theme = (
    await payload.find({
      collection: 'themes',
      where: { name: { equals: input.name } },
      depth: 0,
      limit: 1,
      overrideAccess: true,
    })
  ).docs[0]
  if (!theme) return { ok: false, error: 'not-found' }
  return { ok: true, themeName: theme.name, values: themeValuesFromDoc(theme) }
}

/** A theme's images as ids, for a room's copy (0022). */
function themeImages(theme: Theme) {
  const boxes = theme.boxes
  return {
    mainLogo: relationIdOrNull(theme.mainLogo),
    marquee: (theme.marquee ?? []).map(relationId),
    boxes: {
      style: boxes?.style ?? 'builtIn',
      p1Image: relationIdOrNull(boxes?.p1Image),
      p2Image: relationIdOrNull(boxes?.p2Image),
      titleImage: relationIdOrNull(boxes?.titleImage),
    },
  }
}

/**
 * Renames a room; any member may (0005). The slug stays: the input has no
 * field for it (0006). No feed shows the room's name, so there is nothing
 * to notify.
 */
export async function renameRoom(
  actor: Actor | null,
  input: unknown,
): Promise<CommandResult<{ name: string }>> {
  if (!actor) return { ok: false, error: 'unauthenticated' }
  const parsed = RenameRoomInput.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'invalid', details: fieldErrors(parsed.error.issues) }
  }
  const { slug, name } = parsed.data
  const payload = await getPayloadClient()
  return withRoomLock(slug, async () => {
    const room = await findRoom(slug)
    if (!room) return { ok: false, error: 'not-found' } as const
    await payload.update({ collection: 'rooms', id: room.id, overrideAccess: true, data: { name } })
    return { ok: true, name } as const
  })
}

/**
 * Deletes a room, for its creator or an admin (0005). Open overlays then
 * hear "not-found" and wait, so a new room with the same slug draws on them
 * (0048; issue 04, Decisions).
 */
export async function deleteRoom(actor: Actor | null, input: unknown): Promise<CommandResult> {
  if (!actor) return { ok: false, error: 'unauthenticated' }
  const parsed = RoomRef.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'invalid' }
  const { slug } = parsed.data
  const payload = await getPayloadClient()
  const result = await withRoomLock(slug, async (): Promise<CommandResult> => {
    const room = await findRoom(slug)
    if (!room) return { ok: false, error: 'not-found' }
    if (!canDeleteRoom(actor, { createdBy: relationIdOrNull(room.createdBy) })) {
      return { ok: false, error: 'forbidden' }
    }
    await payload.delete({ collection: 'rooms', id: room.id, overrideAccess: true })
    return { ok: true }
  })

  if (result.ok) await notifyRoomsChanged([slug])
  return result
}

async function findRoom(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'rooms',
    where: { slug: { equals: slug } },
    depth: 0,
    limit: 1,
    overrideAccess: true,
  })
  return docs[0] ?? null
}

export type SaveScoreboardResult = CommandResult<{ saved: ScoreboardInput; savedAt: string }>

export async function saveScoreboard(
  actor: Actor | null,
  slug: string,
  input: unknown,
): Promise<SaveScoreboardResult> {
  if (!actor) return { ok: false, error: 'unauthenticated' }
  // Every attempt counts, valid or not (0016; issue 05, Decisions).
  const verdict = rateLimit('save', String(actor.userId))
  if (!verdict.ok) return { ok: false, error: 'rate-limited', retryAfterS: verdict.retryAfterS }
  const parsed = ScoreboardInput.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'invalid', details: fieldErrors(parsed.error.issues) }
  }
  const payload = await getPayloadClient()
  // Read and written in the room's queue, so a racing save can't undo it (0035).
  const result = await withRoomLock(slug, async (): Promise<SaveScoreboardResult> => {
    const room = await findRoom(slug)
    if (!room) return { ok: false, error: 'not-found' }

    const offered = (room.roomSettings?.games ?? []).map(relationId)
    if (!offered.includes(parsed.data.game)) {
      return {
        ok: false,
        error: 'invalid',
        details: { game: "This room doesn't offer that game" },
      }
    }
    const offeredLogos = (room.roomSettings?.logos ?? []).map(relationId)
    if (parsed.data.logo !== null && !offeredLogos.includes(parsed.data.logo)) {
      return {
        ok: false,
        error: 'invalid',
        details: { logo: "This room doesn't offer that logo" },
      }
    }

    // A save replaces the whole scoreboard group; the last save wins (0009).
    const savedAt = new Date().toISOString()
    await payload.update({
      collection: 'rooms',
      id: room.id,
      overrideAccess: true,
      data: {
        liveScoreboard: {
          ...parsed.data,
          savedBy: actor.userId,
          savedAt,
        },
      },
    })
    // As stored (trimmed), so the dashboard's draft closes on exactly these.
    // `savedAt` lets the tab tell its own save from anyone else's (issue 05).
    return { ok: true, saved: parsed.data, savedAt }
  })

  // Written to Postgres first, broadcast second (0028).
  if (result.ok) await notifyRoomsChanged([slug])
  return result
}

export type SaveBreakResult = CommandResult<{ saved: BreakState; savedAt: string }>

export async function saveBreak(
  actor: Actor | null,
  slug: string,
  input: unknown,
): Promise<SaveBreakResult> {
  if (!actor) return { ok: false, error: 'unauthenticated' }
  // The same per-member bucket as the scoreboard tab (0016).
  const verdict = rateLimit('save', String(actor.userId))
  if (!verdict.ok) return { ok: false, error: 'rate-limited', retryAfterS: verdict.retryAfterS }

  const parsed = BreakInput.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'invalid', details: fieldErrors(parsed.error.issues) }
  }
  // HH:MM becomes an instant here, on the server's clock (0010).
  const state = toBreakState(parsed.data, Date.now())
  if (!state.ok) return { ok: false, error: 'invalid', details: { [state.field]: state.message } }

  const payload = await getPayloadClient()
  const result = await withRoomLock(slug, async (): Promise<SaveBreakResult> => {
    const room = await findRoom(slug)
    if (!room) return { ok: false, error: 'not-found' }

    // A save replaces the whole break group; the last save wins (0009).
    const savedAt = new Date().toISOString()
    await payload.update({
      collection: 'rooms',
      id: room.id,
      overrideAccess: true,
      data: { liveBreak: { ...state.state, savedBy: actor.userId, savedAt } },
    })
    return { ok: true, saved: state.state, savedAt }
  })

  if (result.ok) await notifyRoomsChanged([slug])
  return result
}

export type SaveCustomizationResult = CommandResult<{ saved: CustomizationInput; savedAt: string }>

/**
 * Saves the customize page: the room's theme copy and its room-only settings
 * (0008). The live groups stay as they are, except that a logo the room
 * stops offering stops showing (issue 09, Decisions).
 */
export async function saveCustomization(
  actor: Actor | null,
  slug: string,
  input: unknown,
): Promise<SaveCustomizationResult> {
  if (!actor) return { ok: false, error: 'unauthenticated' }
  const verdict = rateLimit('save', String(actor.userId))
  if (!verdict.ok) return { ok: false, error: 'rate-limited', retryAfterS: verdict.retryAfterS }
  const parsed = CustomizationInput.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      error: 'invalid',
      details: fieldErrors(parsed.error.issues, { deep: true }),
    }
  }
  const { resolution, games, logos, titlePresets, tips, ...theme } = parsed.data
  const payload = await getPayloadClient()

  const result = await withRoomLock(slug, async (): Promise<SaveCustomizationResult> => {
    const room = await findRoom(slug)
    if (!room) return { ok: false, error: 'not-found' }

    // The shown game can't be emptied, and switching it would move the HUD
    // on a live stream, so the member switches it first (issue 10, Decisions).
    const shownGame = relationId(room.liveScoreboard.game)
    if (!games.includes(shownGame)) {
      const game = await payload.findByID({ collection: 'games', id: shownGame, depth: 0 })
      return {
        ok: false,
        error: 'invalid',
        details: {
          games: `${game.name} is on the scoreboard now. Switch the game on the dashboard first.`,
        },
      }
    }
    const shownLogo = room.liveScoreboard.logo ? relationId(room.liveScoreboard.logo) : null
    const dropsShownLogo = shownLogo !== null && !logos.includes(shownLogo)

    const savedAt = new Date().toISOString()
    await payload.update({
      collection: 'rooms',
      id: room.id,
      overrideAccess: true,
      data: {
        ...theme,
        tips: tips.map((text) => ({ text })),
        roomSettings: {
          resolution,
          games,
          logos,
          titlePresets: titlePresets.map((text) => ({ text })),
        },
        // Payload fills the rest of the group from the room read above,
        // inside the room's queue (0035).
        ...(dropsShownLogo && { liveScoreboard: { logo: null } }),
        customizationSavedBy: actor.userId,
        customizationSavedAt: savedAt,
      },
    })
    return { ok: true, saved: parsed.data, savedAt }
  })

  if (result.ok) await notifyRoomsChanged([slug])
  return result
}

const SaveAsThemeInput = z.object({ name: ThemeName, overwrite: z.boolean() })

export type SaveAsThemeResult = CommandResult<{ themeName: string }>

/**
 * Saves the room's last save as a theme (C6), and marks the room as based on
 * it. From the last save, not the page's draft, so the theme is what's on
 * stream (issue 11, Decisions). An existing name is replaced only with
 * `overwrite`, so two members picking one new name can't overwrite each
 * other unawares. Nothing on an overlay changes, so nothing is notified.
 */
export async function saveAsTheme(
  actor: Actor | null,
  slug: string,
  input: unknown,
): Promise<SaveAsThemeResult> {
  if (!actor) return { ok: false, error: 'unauthenticated' }
  const verdict = rateLimit('save', String(actor.userId))
  if (!verdict.ok) return { ok: false, error: 'rate-limited', retryAfterS: verdict.retryAfterS }
  const parsed = SaveAsThemeInput.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'invalid', details: fieldErrors(parsed.error.issues) }
  }
  const { name, overwrite } = parsed.data
  const payload = await getPayloadClient()
  const nameTaken = {
    ok: false,
    error: 'name-taken',
    details: { name: `There is already a theme named ${name}` },
  } as const

  return withRoomLock(slug, async (): Promise<SaveAsThemeResult> => {
    const room = await findRoom(slug)
    if (!room) return { ok: false, error: 'not-found' }
    const values = ThemeValues.safeParse(themeValuesFromDoc(room))
    if (!values.success) {
      return {
        ok: false,
        error: 'invalid',
        details: fieldErrors(values.error.issues, { deep: true }),
      }
    }
    const data = {
      ...values.data,
      tips: values.data.tips.map((text) => ({ text })),
    }

    const existing = (
      await payload.find({
        collection: 'themes',
        where: { name: { equals: name } },
        depth: 0,
        limit: 1,
        overrideAccess: true,
      })
    ).docs[0]
    if (existing && !overwrite) return nameTaken
    try {
      if (existing) {
        await payload.update({ collection: 'themes', id: existing.id, overrideAccess: true, data })
      } else {
        await payload.create({
          collection: 'themes',
          overrideAccess: true,
          data: { name, ...data },
        })
      }
    } catch (error) {
      // Another member created the name since the read above.
      if (error instanceof ValidationError && error.data.errors.some((e) => e.path === 'name')) {
        return nameTaken
      }
      throw error
    }
    await payload.update({
      collection: 'rooms',
      id: room.id,
      overrideAccess: true,
      data: { themeName: name },
    })
    return { ok: true, themeName: name }
  })
}
