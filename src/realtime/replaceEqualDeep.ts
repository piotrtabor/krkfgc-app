type Json = null | boolean | number | string | Json[] | { [key: string]: Json }

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Structural sharing (0036): `next`, but reusing `previous`'s objects and
 * arrays wherever they are deep-equal, so memoized overlay sections see the
 * same reference and don't re-render or restart. Only for parsed JSON.
 */
export function replaceEqualDeep<T>(previous: unknown, next: T): T {
  if (previous === next) return previous as T
  const bothArrays = Array.isArray(previous) && Array.isArray(next)
  if (!bothArrays && !(isPlainObject(previous) && isPlainObject(next))) return next

  const before = previous as Record<string, Json>
  const after = next as Record<string, Json>
  const keys = Object.keys(after)
  const result: Record<string, Json> = bothArrays ? ([] as unknown as Record<string, Json>) : {}
  let equal = keys.length === Object.keys(before).length
  for (const key of keys) {
    result[key] = replaceEqualDeep(before[key], after[key])
    if (result[key] !== before[key] || !(key in before)) equal = false
  }
  return (equal ? previous : result) as T
}
