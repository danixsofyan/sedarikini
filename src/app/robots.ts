import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { env } from '@/lib/env'

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection()
  const isProduction = env.VERCEL_ENV
    ? env.VERCEL_ENV === 'production'
    : env.NODE_ENV === 'production'
  return {
    rules: isProduction
      ? [
          {
            userAgent: '*',
            allow: '/',
            disallow: ['/admin', '/api', '/cart', '/checkout', '/orders'],
          },
        ]
      : [{ userAgent: '*', disallow: '/' }],
    sitemap: `${env.APP_URL}/sitemap.xml`,
  }
}
