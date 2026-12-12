import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const isDev = process.env.NODE_ENV === 'development'

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ''} https://connect.facebook.net https://analytics.tiktok.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.facebook.com https://analytics.tiktok.com https://i.ytimg.com",
  'frame-src https://www.youtube-nocookie.com',
  "font-src 'self'",
  "connect-src 'self' https://www.facebook.com https://connect.facebook.net https://analytics.tiktok.com https://analytics-ipv6.tiktokw.us",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://partner.shopeemobile.com https://partner.test-stable.shopeemobile.com",
  "frame-ancestors 'none'",
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(process.env.BUILD_STANDALONE === '1' ? { output: 'standalone' as const } : {}),
  cacheComponents: true,
  // The article import endpoint reads the Markdown files at run time.
  outputFileTracingIncludes: { '/api/v1/posts/import': ['./content/posts/*.md'] },
  partialPrefetching: true,
  // The Vercel Hobby image optimisation quota is used up (402 on /_next/image), so /media resizes
  // stored images itself and the CDN caches each width.
  images: {
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
  },
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  headers: async () => [{ source: '/:path*', headers: securityHeaders }],
  rewrites: async () => [{ source: '/blog/:slug.md', destination: '/blog-md/:slug' }],
  redirects: async () => [{ source: '/cart', destination: '/products?cart=1', permanent: false }],
}

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

export default withNextIntl(nextConfig)
