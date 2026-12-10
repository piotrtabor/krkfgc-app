// Load .env, then point Payload at the test database, so tests never touch
// development data (0039).
import 'dotenv/config'

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL
}
