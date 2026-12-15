// `pnpm db:clone <name>`: a copy of the dev database, for a second dev
// server or worktree. `pnpm db:clone --all`: make every copy again.
// The copy runs inside the Postgres container, so it needs no Postgres tools
// on the host and works the same in any shell. The dev server may keep
// running; a server using a copy is disconnected while it's made again.
import { spawnSync } from 'node:child_process'

import { cloneDatabases, clonesToRefresh, DEV_DATABASE } from '../../src/dev/dbClone'

const USER = 'krkfgc' // docker-compose.yml

/** Runs `script` in the Postgres container's shell; stops on any failure. */
function inPostgres(script: string): string {
  const run = spawnSync('docker', ['compose', 'exec', '-T', 'postgres', 'sh', '-ec', script], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  if (run.status !== 0) {
    console.error('Is Postgres up? Run `pnpm db:up` first.')
    process.exit(1)
  }
  return run.stdout
}

const psql = `psql -U ${USER} -d postgres -v ON_ERROR_STOP=1 -qAt`

function clone(database: string, testDatabase?: string) {
  inPostgres(
    [
      `${psql} -c 'DROP DATABASE IF EXISTS ${database} WITH (FORCE)' -c 'CREATE DATABASE ${database} OWNER ${USER}'`,
      `pg_dump -U ${USER} --no-owner ${DEV_DATABASE} | psql -U ${USER} -d ${database} -v ON_ERROR_STOP=1 -q > /dev/null`,
      // The test database stays empty: integration tests build it each run.
      testDatabase
        ? `[ -n "$(${psql} -c "SELECT 1 FROM pg_database WHERE datname = '${testDatabase}'")" ] || ${psql} -c 'CREATE DATABASE ${testDatabase} OWNER ${USER}'`
        : 'true',
    ].join('\n'),
  )
}

const url = (database: string) => `postgres://${USER}:${USER}@localhost:5433/${database}`
const arg = process.argv[2]

if (!arg) {
  console.error('Usage: pnpm db:clone <name>   or   pnpm db:clone --all')
  process.exit(1)
} else if (arg === '--all') {
  const copies = clonesToRefresh(
    inPostgres(`${psql} -c 'SELECT datname FROM pg_database'`).split('\n'),
  )
  for (const database of copies) {
    clone(database)
    console.log(`Made again: ${database}`)
  }
  if (copies.length === 0) console.log('No copies yet: make one with pnpm db:clone <name>')
} else {
  let names: ReturnType<typeof cloneDatabases>
  try {
    names = cloneDatabases(arg)
  } catch (error) {
    console.error((error as Error).message)
    process.exit(1)
  }
  const { database, testDatabase } = names
  clone(database, testDatabase)
  console.log(`Copied ${DEV_DATABASE} into ${database}. For that server's .env:`)
  console.log(`DATABASE_URL=${url(database)}`)
  console.log(`TEST_DATABASE_URL=${url(testDatabase)}`)
}
