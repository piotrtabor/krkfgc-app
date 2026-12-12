import { defineConfig, devices } from '@playwright/test'
import 'dotenv/config'

// End-to-end tests run against the dev server and the development database,
// which `pnpm seed` must have filled. Each test makes its own room (0039).
export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: process.env.CI ? 'list' : 'html',
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    // Signs in once as the member `pnpm seed` creates from E2E_MEMBER_EMAIL.
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chromium',
        // Every page starts signed in; overlay pages opt out (SIGNED_OUT).
        storageState: 'playwright/.auth/member.json',
      },
    },
  ],
  webServer: {
    command: 'pnpm dev',
    reuseExistingServer: !process.env.CI,
    url: 'http://localhost:3000/rooms',
    timeout: 180_000,
  },
})
