import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    // Component tests opt into jsdom with `// @vitest-environment jsdom`.
    environment: 'node',
    setupFiles: ['./vitest.setup.ts'],
    globalSetup: ['./tests/int/reset-database.ts'],
    // Unit tests sit next to their module; integration tests in tests/int (0039).
    include: [
      'src/**/*.test.ts',
      'src/**/*.test.tsx',
      'ops/**/*.test.ts',
      'tests/int/**/*.int.spec.ts',
    ],
    // Integration tests share one Payload instance and database schema.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
})
