import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { env } from '@/lib/env'
import { listPublicProducts } from '@/server/services/catalog.service'
import { listPublicPosts } from '@/server/services/post.service'

const latest = (dates: Date[]) => new Date(Math.max(0, ...dates.map((date) => date.getTime())))

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection()
  const [products, posts] = await Promise.all([listPublicProducts(), listPublicPosts()])
  const productsModified = latest(products.map((product) => product.updatedAt))
  const postsModified = latest(posts.map((post) => post.updatedAt))
  const siteModified = latest([productsModified, postsModified])
  return [
    { url: env.APP_URL, lastModified: siteModified, changeFrequency: 'weekly', priority: 1 },
    {
      url: `${env.APP_URL}/products`,
      lastModified: productsModified,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${env.APP_URL}/blog`,
      lastModified: postsModified,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    ...['privacy', 'terms'].map((page) => ({
      url: `${env.APP_URL}/${page}`,
      changeFrequency: 'yearly' as const,
      priority: 0.2,
    })),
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
