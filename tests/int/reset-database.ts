import pg from 'pg'
import type { TestProject } from 'vitest/node'

/**
 * The database name in `url`, if it is safe to wipe: only a name ending in
 * `_test`, so a wrong URL can never empty the development database.
 */
export function testDatabaseName(url: string): string {
  const name = new URL(url).pathname.slice(1)
  if (!name.endsWith('_test')) {
    throw new Error(`Refusing to reset "${name}": only a database named *_test is reset`)
  }
  return name
}

/**
 * Runs once before every test run. It empties the test database at the
 * start, not the end: cleanup after a run is skipped by a crash or Ctrl+C,
 * so the next run would inherit the mess. Payload recreates the tables when
 * it starts, and each test file seeds what it needs.
 */
export default async function setup(project: TestProject) {
  // vitest.setup.ts only runs inside test files, so this needs its own load.
  await import('dotenv/config')
  const url = process.env.TEST_DATABASE_URL
  if (!url) throw new Error('Set TEST_DATABASE_URL (see .env.example)')
  testDatabaseName(url)

  const client = new pg.Client({ connectionString: url })
  await client.connect()
  try {
    await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public')
  } finally {
    await client.end()
  }

  project.provide('runStartedAt', new Date().toISOString())
}

declare module 'vitest' {
  export interface ProvidedContext {
    runStartedAt: string
  }
}
