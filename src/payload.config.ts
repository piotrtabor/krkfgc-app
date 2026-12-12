import { postgresAdapter } from '@payloadcms/db-postgres'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'

import { Games } from './collections/Games'
import { Rooms } from './collections/Rooms'
import { Themes } from './collections/Themes'
import { Users } from './collections/Users'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Rooms, Games, Themes, Users],
  // Unused: server code reads through the Local API, and /admin uses REST (0052).
  graphQL: { disable: true },
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    // A stuck query fails instead of waiting forever, which would also hold
    // that room's broadcast queue (0053).
    pool: {
      connectionString: process.env.DATABASE_URL || '',
      connectionTimeoutMillis: 5_000,
      statement_timeout: 10_000,
      query_timeout: 15_000,
    },
  }),
  plugins: [],
})
