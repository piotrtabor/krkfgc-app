const reloadedKey = 'krkfgc.reloadedForBuild'

/**
 * Whether an overlay should reload because the server now runs another build
 * than the one its page came from (issue 08, Decisions). True at most once
 * per server build, remembered in `storage` (the tab's sessionStorage), so a
 * page that keeps coming from an old build can't reload in a loop. Without a
 * build ID on either side (`pnpm dev`) never.
 */
export function reloadForNewBuild(
  pageBuild: string | null,
  serverBuild: string | null,
  storage: Pick<Storage, 'getItem' | 'setItem'>,
): boolean {
  if (!pageBuild || !serverBuild || pageBuild === serverBuild) return false
  if (storage.getItem(reloadedKey) === serverBuild) return false
  storage.setItem(reloadedKey, serverBuild)
  return true
}
