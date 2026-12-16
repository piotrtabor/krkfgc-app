// Load .env, then point Payload at the test database, so tests never touch
// development data (0039).
import 'dotenv/config'

import os from 'node:os'
import path from 'node:path'

// No fallback to DATABASE_URL: that is the development database.
if (!process.env.TEST_DATABASE_URL) {
  throw new Error(
    'Set TEST_DATABASE_URL (see .env.example): tests never use the development database',
  )
}
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL

// Uploads from tests go to a temporary folder, never into development's media/.
process.env.MEDIA_DIR = path.join(os.tmpdir(), 'krkfgc-test-media')
