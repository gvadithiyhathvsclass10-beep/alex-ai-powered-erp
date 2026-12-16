import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {
    unoptimized: true,
  },
  experimental: {
    // Next.js buffers every request body before it reaches a route handler
    // when middleware/proxy is present, and silently truncates it at 10MB by
    // default. Document uploads allow up to 50MB, so raise the copy limit
    // above that (55MB leaves room for the multipart envelope).
    proxyClientMaxBodySize: '55mb',
  },
  cacheComponents: false,
  partialPrefetching: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  async rewrites() {
    return [
      {
        source: '/dashboard/:path+',
        destination: '/:path+',
      },
    ]
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
