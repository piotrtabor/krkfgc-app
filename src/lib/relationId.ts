/**
 * The id of a Payload relationship value, whether or not the read populated
 * it (depth 0 gives the id, depth ≥ 1 the document).
 */
export const relationId = (value: number | { id: number }) =>
  typeof value === 'object' ? value.id : value
