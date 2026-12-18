import type { Pool } from 'pg'

import { healthResponse } from '@/health/check'
import { getPayloadClient } from '@/lib/payload'

// Each check must reach the database: never rendered at build time or cached.
export const dynamic = 'force-dynamic'

// Outside the (payload) group, which is Payload's generated code; a static
// segment wins over Payload's `api/[...slug]`.
export function GET() {
  return healthResponse(async () => {
    const payload = await getPayloadClient()
    // The Postgres adapter's pool, which Payload's own queries use.
    await (payload.db as unknown as { pool: Pool }).pool.query('select 1')
  }, 3_000)
}
