import { connect, requireDatabaseUrl } from './db.mjs'
import { loadPosts } from './posts.mjs'

const [POSTS_DIR] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
const dryRun = process.argv.includes('--dry-run')
requireDatabaseUrl(
  'Usage: DATABASE_URL=... node scripts/import-posts.mjs <posts-dir> [--dry-run]',
  POSTS_DIR
)

const posts = loadPosts(POSTS_DIR)

async function upsertCover(tx, post) {
  const { key, width, height, size } = post.cover
  await tx`
    insert into core.media (storage_key, mime_type, size_bytes, width, height, alt)
    values (${key}, 'image/webp', ${size}, ${width}, ${height}, ${post.title})
    on conflict (storage_key) do nothing`
  return tx`select id as media_id from core.media where storage_key = ${key} and deleted_at is null`
}

async function findCover(tx, post, ids) {
  if (post.cover) return upsertCover(tx, post)
  if (!post.products.length) return []
  return tx`
    select media_id from store.product_images
    where product_id = ${ids.get(post.products[0])}
    order by sort_order, created_at limit 1`
}

const sql = connect()
const ROLLBACK = Symbol('dry-run rollback')

try {
  await sql
    .begin(async (tx) => {
      for (const post of posts) {
        const found = post.products.length
          ? await tx`
              select id, slug from store.products
              where slug in ${tx(post.products)} and deleted_at is null`
          : []
        const ids = new Map(found.map((row) => [row.slug, row.id]))
        const missing = post.products.filter((slug) => !ids.has(slug))
        if (missing.length) throw new Error(`${post.slug}: unknown products ${missing.join(', ')}`)

        const [cover] = await findCover(tx, post, ids)
        const row = {
          slug: post.slug,
          title: post.title,
          excerpt: post.excerpt,
          content_markdown: post.contentMarkdown,
          content_html: post.contentHtml,
          faq: tx.json(post.faq),
          cover_media_id: cover?.media_id ?? null,
          status: 'published',
          published_at: post.publishedAt,
          meta_title: post.metaTitle,
          meta_description: post.metaDescription,
        }
        const columns = Object.keys(row)
        await tx`
          insert into blog.posts ${tx(row)}
          on conflict (slug) where deleted_at is null do update set
            ${tx.unsafe(columns.map((column) => `${column} = excluded.${column}`).join(', '))},
            updated_at = now()
          where (${tx.unsafe(columns.map((column) => `blog.posts.${column}`).join(', '))})
            is distinct from (${tx.unsafe(columns.map((column) => `excluded.${column}`).join(', '))})`
        const [{ id }] = await tx`
          select id from blog.posts where slug = ${post.slug} and deleted_at is null`

        await tx`delete from blog.post_products where post_id = ${id}`
        if (ids.size)
          await tx`
            insert into blog.post_products ${tx([...ids.values()].map((productId) => ({ post_id: id, product_id: productId })))}`

        const words = post.contentMarkdown.split(/\s+/).filter(Boolean).length
        process.stdout.write(
          `${post.slug}: ${words} words, ${ids.size} products, cover ${row.cover_media_id ?? 'none'}\n`
        )
      }
      if (dryRun) throw ROLLBACK
    })
    .catch((error) => {
      if (error !== ROLLBACK) throw error
    })
  process.stdout.write(`${dryRun ? 'Dry run (rolled back)' : 'Imported'}: ${posts.length} posts\n`)
} finally {
  await sql.end()
}
