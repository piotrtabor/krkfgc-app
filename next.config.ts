import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // The Docker image runs .next/standalone/server.js (issue 03).
  output: 'standalone',
  // Testing on a phone in development goes through an HTTPS tunnel,
  // because the session cookie is always Secure (AGENTS.md).
  allowedDevOrigins: ['*.trycloudflare.com'],
  // Payload's "Forgot password?" form says an email was sent, and we send
  // none (0004). /login says to ask an admin.
  redirects: () => [{ source: '/admin/forgot', destination: '/login', permanent: false }],
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
