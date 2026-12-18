import { sql } from '@payloadcms/db-postgres'
import type { PostgresAdapter } from '@payloadcms/db-postgres'

import { healthResponse } from '@/health/check'
import { getPayloadClient } from '@/lib/payload'

// Each check must reach the database: never rendered at build time or cached.
export const dynamic = 'force-dynamic'

// Outside the (payload) group, which is Payload's generated code; a static
// segment wins over Payload's `api/[...slug]`.
export function GET() {
  return healthResponse(async () => {
    const payload = await getPayloadClient()
    await (payload.db as PostgresAdapter).drizzle.execute(sql`select 1`)
  }, 3_000)
}
