import { pathToFileURL } from 'node:url'
import { connect, requireDatabaseUrl } from './db.mjs'
import { loadPosts } from './posts.mjs'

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

const ROLLBACK = Symbol('dry-run rollback')

async function importPost(tx, post) {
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
  return { slug: post.slug, products: ids.size, cover: row.cover_media_id }
}

/**
 * Upserts every article in one transaction, so a bad row leaves the blog unchanged. Shared by the
 * command line and POST /api/v1/posts/import, which runs it without GitHub Actions.
 */
export async function importPosts(sql, posts, { dryRun = false } = {}) {
  const results = []
  await sql
    .begin(async (tx) => {
      for (const post of posts) results.push(await importPost(tx, post))
      if (dryRun) throw ROLLBACK
    })
    .catch((error) => {
      if (error !== ROLLBACK) throw error
    })
  return results
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [dir] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
  const dryRun = process.argv.includes('--dry-run')
  requireDatabaseUrl(
    'Usage: DATABASE_URL=... node scripts/import-posts.mjs <posts-dir> [--dry-run]',
    dir
  )
  const sql = connect()
  try {
    const results = await importPosts(sql, loadPosts(dir), { dryRun })
    for (const { slug, products, cover } of results)
      process.stdout.write(`${slug}: ${products} products, cover ${cover ?? 'none'}\n`)
    process.stdout.write(
      `${dryRun ? 'Dry run (rolled back)' : 'Imported'}: ${results.length} posts\n`
    )
  } finally {
    await sql.end()
  }
}
