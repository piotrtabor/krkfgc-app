/**
 * A library file's URL with a content version, so a replaced image gets a
 * new address and no browser or OBS shows a cached copy (L4, 0007). The
 * version is the item's `updatedAt`: renaming the item changes it too,
 * which costs one extra download (issue 09, Decisions).
 */
export function assetUrl(doc: { url: string; updatedAt: string }): string {
  return `${doc.url}?v=${Date.parse(doc.updatedAt)}`
}
