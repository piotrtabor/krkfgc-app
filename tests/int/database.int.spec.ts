import { expect, it } from 'vitest'

import { getPayloadClient } from '@/lib/payload'

// The parts of node-postgres's Pool these tests use. `pg` comes in through
// Payload's Postgres adapter and isn't a direct dependency.
type Query = (sql: string) => Promise<{ rows: Record<string, unknown>[] }>
type Pool = {
  query: Query
  connect: () => Promise<{ query: Query; release: () => void }>
  options: { query_timeout?: number; connectionTimeoutMillis?: number }
}

async function pool(): Promise<Pool> {
  const payload = await getPayloadClient()
  return (payload.db as unknown as { pool: Pool }).pool
}

it('gives every connection a server-side statement timeout (0053)', async () => {
  const { rows } = await (await pool()).query('SHOW statement_timeout')
  expect(rows[0].statement_timeout).toBe('10s')
})

it('stops a statement that runs past the limit instead of waiting forever (0053)', async () => {
  const client = await (await pool()).connect()
  try {
    // The same mechanism as the 10 s limit, shortened so the test is quick.
    await client.query('SET statement_timeout = 200')
    await expect(client.query('SELECT pg_sleep(5)')).rejects.toThrow(/statement timeout/)
  } finally {
    await client.query('RESET statement_timeout').catch(() => {})
    client.release()
  }
})

it('gives up on Postgres that never answers, and on a pool with no free connection (0053)', async () => {
  const { options } = await pool()
  expect(options.query_timeout).toBe(15_000)
  expect(options.connectionTimeoutMillis).toBe(5_000)
})
