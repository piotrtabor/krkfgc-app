import { sql } from '@payloadcms/db-postgres'
import type { PostgresAdapter } from '@payloadcms/db-postgres'

import { healthResponse } from '@/health/check'
import { getPayloadClient } from '@/lib/payload'

// Each check must reach the database: never prerendered or cached.
export const dynamic = 'force-dynamic'

// A more specific route than Payload's `api/[...slug]`, so Next serves it first.
export function GET() {
  return healthResponse(async () => {
    const payload = await getPayloadClient()
    await (payload.db as PostgresAdapter).drizzle.execute(sql`select 1`)
  }, 3_000)
}
