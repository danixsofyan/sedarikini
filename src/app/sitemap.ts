import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { env } from '@/lib/env'
import { listPublicProducts } from '@/server/services/catalog.service'
import { listPublicPosts } from '@/server/services/post.service'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection()
  const [products, posts] = await Promise.all([listPublicProducts(), listPublicPosts()])
  return [
    { url: env.APP_URL, changeFrequency: 'weekly', priority: 1 },
    { url: `${env.APP_URL}/products`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${env.APP_URL}/blog`, changeFrequency: 'weekly', priority: 0.8 },
    ...products.map((product) => ({
      url: `${env.APP_URL}/products/${product.slug}`,
      lastModified: product.updatedAt,
      priority: 0.8,
    })),
    ...posts.map((post) => ({
      url: `${env.APP_URL}/blog/${post.slug}`,
      lastModified: post.updatedAt,
      priority: 0.7,
    })),
  ]
}
