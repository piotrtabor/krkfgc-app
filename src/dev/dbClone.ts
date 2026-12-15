/** The development database every copy is made from (docker-compose.yml). */
export const DEV_DATABASE = 'krkfgc'

// Names go into SQL and a shell command unquoted-safe only because of this
// pattern, so it allows nothing else.
const namePattern = /^[a-z0-9_]{1,40}$/

/**
 * The databases a copy named `name` uses: a copy of the dev database, and
 * its own test database for `pnpm test:int` (which empties it every run).
 */
export function cloneDatabases(name: string): { database: string; testDatabase: string } {
  if (!namePattern.test(name) || name === 'test' || name.endsWith('_test')) {
    throw new Error(
      `"${name}" can't name a copy: use 1–40 lowercase letters, digits and _, not ending in _test`,
    )
  }
  const database = `${DEV_DATABASE}_${name}`
  return { database, testDatabase: `${database}_test` }
}

/** Of all the databases on the server, the copies `--all` makes again. */
export function clonesToRefresh(databases: string[]): string[] {
  return databases
    .filter((name) => name.startsWith(`${DEV_DATABASE}_`) && !name.endsWith('_test'))
    .filter((name) => namePattern.test(name.slice(DEV_DATABASE.length + 1)))
    .sort()
}
