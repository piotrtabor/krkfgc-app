import { postgresAdapter } from '@payloadcms/db-postgres'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'

import { Games } from './collections/Games'
import { BoxImages, GameScreenshots, Logos, MarqueeImages } from './collections/library'
import { MAX_UPLOAD_BYTES } from './collections/library/uploadCollection'
import { DEFAULT_OVERLAY_FEEDS_PER_IP, overlayFeedLimit } from './limits/feeds'
import { Rooms } from './collections/Rooms'
import { Themes } from './collections/Themes'
import { Users } from './collections/Users'
import { serverUrl } from './lib/siteUrl'
import { migrations } from './migrations'
import { seedOnStartup } from './seed/startup'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    // The app's own icons (src/app), in place of Payload's.
    meta: {
      icons: [
        { rel: 'icon', type: 'image/png', url: '/icon.png' },
        { rel: 'apple-touch-icon', type: 'image/png', url: '/apple-icon.png' },
      ],
    },
  },
  serverURL: serverUrl(),
  collections: [Rooms, Games, Themes, Logos, MarqueeImages, BoxImages, GameScreenshots, Users],
  upload: { limits: { fileSize: MAX_UPLOAD_BYTES } },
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
    // Development pushes the schema; production runs these migrations at
    // startup, before serving (issue 03). `pnpm migrate:check` in CI catches
    // a collection change without its migration.
    prodMigrations: migrations,
  }),
  // After the migrations. Only in production, where the same condition
  // runs prodMigrations: dev and test databases are seeded by `pnpm seed`
  // and by the tests themselves.
  onInit: async (payload) => {
    // Set only for a load test's run (issue 14): it must not stay on.
    if (overlayFeedLimit.overridden) {
      payload.logger.warn(
        `OVERLAY_FEEDS_PER_IP=${overlayFeedLimit.limit} replaces the limit of ${DEFAULT_OVERLAY_FEEDS_PER_IP} overlay feeds per IP. Remove it from .env after the load test.`,
      )
    }
    if (process.env.NODE_ENV === 'production') await seedOnStartup(payload, process.env)
  },
  plugins: [],
})
