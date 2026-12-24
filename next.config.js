// Proxy to the region in NEXT_PUBLIC_POSTHOG_HOST: us.i.posthog.com or eu.i.posthog.com
const posthogRegion = process.env.NEXT_PUBLIC_POSTHOG_HOST?.includes('eu.') ? 'eu' : 'us'

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  pageExtensions: ['js', 'jsx', 'md', 'mdx'],
  devIndicators: {
    buildActivity: false,
  },
  async redirects() {
    return [
      {
        source: '/blog/:slug',
        destination: '/blogs/:slug',
        permanent: true,
      },
    ]
  },
  async rewrites() {
    return [
      {
        source: '/ingest/static/:path*',
        destination: `https://${posthogRegion}-assets.i.posthog.com/static/:path*`,
      },
      {
        source: '/ingest/array/:path*',
        destination: `https://${posthogRegion}-assets.i.posthog.com/array/:path*`,
      },
      {
        source: '/ingest/:path*',
        destination: `https://${posthogRegion}.i.posthog.com/:path*`,
      },
    ]
  },
  // This is required to support PostHog trailing slash API requests
  skipTrailingSlashRedirect: true,
}

module.exports = nextConfig
