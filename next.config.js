// The portfolio's PostHog project (842314) is hosted in the US.

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  pageExtensions: ['js', 'jsx', 'md', 'mdx'],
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
        destination: `https://us-assets.i.posthog.com/static/:path*`,
      },
      {
        source: '/ingest/array/:path*',
        destination: `https://us-assets.i.posthog.com/array/:path*`,
      },
      {
        source: '/ingest/:path*',
        destination: `https://us.i.posthog.com/:path*`,
      },
    ]
  },
  // This is required to support PostHog trailing slash API requests
  skipTrailingSlashRedirect: true,
}

module.exports = nextConfig
