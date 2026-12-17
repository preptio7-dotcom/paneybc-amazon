/** @type {import('next').NextConfig} */
// Cap concurrent fs I/O during the build trace (prevents EMFILE on CI
// containers with low file-descriptor limits, e.g. AWS Amplify).
import './scripts/limit-fs-concurrency.cjs'
import createBundleAnalyzer from '@next/bundle-analyzer'

const withBundleAnalyzer = createBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
})

const remotePatterns = [
  {
    protocol: 'https',
    hostname: 'api.dicebear.com',
  },
  {
    protocol: 'https',
    hostname: 'api.multiavatar.com',
  },
  {
    protocol: 'https',
    hostname: 'models.readyplayer.me',
  },
  {
    protocol: 'https',
    hostname: '**.r2.dev',
  },
  {
    protocol: 'https',
    hostname: '**.r2.cloudflarestorage.com',
  },
]

const r2PublicUrl = process.env.R2_PUBLIC_URL || process.env.R2_PUBLIC_BASE_URL
if (r2PublicUrl) {
  try {
    const parsed = new URL(r2PublicUrl)
    remotePatterns.push({
      protocol: parsed.protocol.replace(':', ''),
      hostname: parsed.hostname,
    })
  } catch {
    // Ignore invalid URL format, fallback patterns above still apply.
  }
}

const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    optimizeCss: true,
    cpus: 1,
    workerThreads: false,
  },
  images: {
    unoptimized: true,
    remotePatterns,
  },
  productionBrowserSourceMaps: false,
  webpack: (config, { dev }) => {
    if (dev) {
      config.devtool = false
    }
    return config
  },
  async redirects() {
    return [
      {
        // The /practice landing page was retired; mock-test sub-routes
        // (/practice/foa-mock etc.) remain available.
        source: '/practice',
        destination: '/demo',
        permanent: false,
      },
    ]
  },
}

export default withBundleAnalyzer(nextConfig)
