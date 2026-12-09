import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { marked } from 'marked'
import postgres from 'postgres'
import sanitizeHtml from 'sanitize-html'

const [POSTS_DIR] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
const dryRun = process.argv.includes('--dry-run')
if (!process.env.DATABASE_URL || !POSTS_DIR) {
  process.stderr.write(
    'Usage: DATABASE_URL=... node scripts/import-posts.mjs <posts-dir> [--dry-run]\n'
  )
  process.exit(1)
}

// Keep in sync with src/lib/markdown.ts (that module is server-only TypeScript).
const sanitizeOptions = {
  allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'h1', 'h2'],
  allowedAttributes: {
    a: ['href', 'title', 'rel', 'target'],
    img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: { img: ['https'] },
  allowProtocolRelative: false,
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }),
    img: sanitizeHtml.simpleTransform('img', { loading: 'lazy' }),
  },
}
const renderMarkdown = (markdown) =>
  sanitizeHtml(marked.parse(markdown, { async: false }), sanitizeOptions)

// ponytail: YAML subset only (scalars, lists of scalars, lists of flat maps); add the `yaml` package if frontmatter grows.
const scalar = (raw) => {
  const value = raw.trim()
  if (value.startsWith('"')) return JSON.parse(value)
  if (value.startsWith("'")) return value.slice(1, -1).replaceAll("''", "'")
  return value
}

function parseFrontmatter(text, file) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!match) throw new Error(`${file}: missing frontmatter`)
  const data = {}
  let list = null
  let item = null
  for (const line of match[1].split('\n')) {
    if (!line.trim()) continue
    let m
    if ((m = line.match(/^(\w+):\s*(.*)$/))) {
      item = null
      list = m[2] ? null : (data[m[1]] = [])
      if (m[2]) data[m[1]] = scalar(m[2])
    } else if (list && (m = line.match(/^\s+-\s+(\w+):\s+(.+)$/))) {
      item = { [m[1]]: scalar(m[2]) }
      list.push(item)
    } else if (list && (m = line.match(/^\s+-\s+(.+)$/))) {
      item = null
      list.push(scalar(m[1]))
    } else if (item && (m = line.match(/^\s+(\w+):\s+(.+)$/))) {
      item[m[1]] = scalar(m[2])
    } else {
      throw new Error(`${file}: unsupported frontmatter line: ${line}`)
    }
  }
  return { data, body: match[2].trim() }
}

function loadPost(file) {
  const { data, body } = parseFrontmatter(readFileSync(join(POSTS_DIR, file), 'utf8'), file)
  const fail = (message) => {
    throw new Error(`${file}: ${message}`)
  }
  for (const key of ['title', 'slug', 'excerpt', 'meta_title', 'meta_description', 'published_at'])
    if (typeof data[key] !== 'string' || !data[key]) fail(`${key} is required`)
  if (`${data.slug}.md` !== file) fail('slug must match the file name')
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug)) fail('slug must be kebab-case')
  for (const key of ['title', 'meta_title'])
    if (data[key].length > 60) fail(`${key} is longer than 60 characters`)
  if (data.meta_description.length > 160) fail('meta_description is longer than 160 characters')
  const publishedAt = new Date(data.published_at)
  if (Number.isNaN(publishedAt.getTime())) fail('published_at is not a valid date')
  const products = data.products ?? []
  if (!Array.isArray(products) || products.some((slug) => typeof slug !== 'string'))
    fail('products must be a list of slugs')
  const faq = data.faq ?? []
  if (
    !Array.isArray(faq) ||
    faq.some((entry) => typeof entry?.question !== 'string' || typeof entry?.answer !== 'string')
  )
    fail('faq must be a list of {question, answer}')
  return {
    slug: data.slug,
    title: data.title,
    excerpt: data.excerpt,
    metaTitle: data.meta_title,
    metaDescription: data.meta_description,
    publishedAt,
    products,
    faq: faq.map(({ question, answer }) => ({ question, answer })),
    contentMarkdown: body,
    contentHtml: renderMarkdown(body),
  }
}

const posts = readdirSync(POSTS_DIR)
  .filter((file) => file.endsWith('.md'))
  .sort()
  .map(loadPost)

const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 })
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

        const [cover] = post.products.length
          ? await tx`
              select media_id from store.product_images
              where product_id = ${ids.get(post.products[0])}
              order by sort_order, created_at limit 1`
          : []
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
        // Only touch updated_at when something changed, so re-runs keep the "Diperbarui" date.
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
