import { z } from 'zod'

/** A relationship value as a client sends it: a document's id. */
export const RecordId = z.number().int().positive()

/**
 * The id of a Payload relationship value, whether or not the read populated
 * it (depth 0 gives the id, depth ≥ 1 the document).
 */
export const relationId = (value: number | { id: number }) =>
  typeof value === 'object' ? value.id : value

/** `relationId` for an optional relationship, which Payload reads as null. */
export const relationIdOrNull = (value: number | { id: number } | null | undefined) =>
  value == null ? null : relationId(value)
