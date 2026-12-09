import 'server-only'
import { env } from '@/lib/env'
import { formatRupiah } from '@/lib/format'
import { listPublicProducts } from './catalog.service'
import { listPublicPosts, listPublicPostsFull } from './post.service'
import { getPublicSettings } from './settings.service'

export async function llmsIndex() {
  const [settings, products, posts] = await Promise.all([
    getPublicSettings(),
    listPublicProducts(),
    listPublicPosts(),
  ])
  return [
    `# ${settings.storeName}`,
    '',
    `> ${settings.tagline}`,
    '',
    'Sedarikini is an Indonesian shop that makes reusable household products: washable cotton face pads (kapas wajah kain), cloth menstrual pads (menspad kain), and wet bags. All products are handmade in Bandung Barat, West Java. Prices are in Indonesian rupiah and orders ship across Indonesia.',
    '',
    '## Products',
    ...products.map((product) =>
      `- [${product.name}](${env.APP_URL}/products/${product.slug}): ${product.summary ?? ''} From ${formatRupiah(product.minPrice)}.`.trim()
    ),
    '',
    '## Articles',
    ...posts.map((post) =>
      `- [${post.title}](${env.APP_URL}/blog/${post.slug}.md): ${post.excerpt ?? ''}`.trim()
    ),
    '',
    '## Optional',
    `- [Full article text](${env.APP_URL}/llms-full.txt)`,
    '',
  ].join('\n')
}

export async function llmsFull() {
  const posts = await listPublicPostsFull()
  return posts
    .map((post) =>
      [
        `# ${post.title}`,
        '',
        `Source: ${env.APP_URL}/blog/${post.slug}`,
        post.publishedAt ? `Published: ${post.publishedAt.toISOString().slice(0, 10)}` : '',
        '',
        post.contentMarkdown,
        ...(post.faq.length > 0
          ? ['', '## FAQ', ...post.faq.map((item) => `\n### ${item.question}\n\n${item.answer}`)]
          : []),
      ].join('\n')
    )
    .join('\n\n---\n\n')
}
