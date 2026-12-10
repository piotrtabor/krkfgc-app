import type { Actor } from '@/access/actor'
import { getPayloadClient } from '@/lib/payload'
import { ScoreboardInput } from '@/live-state/scoreboard'
import { notifyRoomsChanged } from '@/realtime/broadcast'

import { CreateRoomInput, DEFAULT_THEME_NAME } from './rules'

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
  | 'no-theme'
  | 'no-game'

export type CommandResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; error: CommandError; details?: Record<string, string> }

/** Turns zod issues into `{ field: message }` for the form. */
function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const details: Record<string, string> = {}
  for (const issue of issues) {
    const field = String(issue.path[0] ?? 'form')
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

  // Until the dashboard can pick a game (issue 05), a room starts on the
  // first seeded game.
  const game = (
    await payload.find({ collection: 'games', sort: 'createdAt', limit: 1, overrideAccess: true })
  ).docs[0]
  if (!game) return { ok: false, error: 'no-game' }

  try {
    await payload.create({
      collection: 'rooms',
      overrideAccess: true,
      data: {
        slug,
        name,
        createdBy: actor.userId ?? undefined,
        themeName: theme.name,
        colours: { ...theme.colours },
        liveScoreboard: { game: game.id, p1Name: '', p2Name: '', p1Score: 0, p2Score: 0 },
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

export async function saveScoreboard(
  actor: Actor | null,
  slug: string,
  input: unknown,
): Promise<CommandResult> {
  if (!actor) return { ok: false, error: 'unauthenticated' }
  const parsed = ScoreboardInput.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'invalid', details: fieldErrors(parsed.error.issues) }
  }
  const payload = await getPayloadClient()

  const room = (
    await payload.find({
      collection: 'rooms',
      where: { slug: { equals: slug } },
      depth: 0,
      limit: 1,
      overrideAccess: true,
    })
  ).docs[0]
  if (!room) return { ok: false, error: 'not-found' }

  // A save replaces the whole scoreboard group (0009). The game stays as it
  // is until the dashboard can change it (issue 05).
  await payload.update({
    collection: 'rooms',
    id: room.id,
    overrideAccess: true,
    data: {
      liveScoreboard: { ...parsed.data, game: room.liveScoreboard.game },
    },
  })

  // Written to Postgres first, broadcast second (0028).
  await notifyRoomsChanged([slug])
  return { ok: true }
}
