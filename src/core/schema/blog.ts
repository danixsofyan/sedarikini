import { sql } from 'drizzle-orm'
import {
  check,
  foreignKey,
  index,
  jsonb,
  pgSchema,
  primaryKey,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { id, inList, lifecycle, timestamps, tz } from './columns'
import { media, users } from './core'
import { products } from './store'

export const blogSchema = pgSchema('blog')

export const POST_STATUSES = ['draft', 'scheduled', 'published'] as const
export const TAXONOMY_TYPES = ['category', 'tag'] as const

export type FaqItem = { question: string; answer: string }

export const posts = blogSchema.table(
  'posts',
  {
    ...id,
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    excerpt: text('excerpt'),
    contentMarkdown: text('content_markdown').notNull().default(''),
    contentHtml: text('content_html').notNull().default(''),
    faq: jsonb('faq').$type<FaqItem[]>().notNull().default([]),
    coverMediaId: uuid('cover_media_id'),
    status: text('status', { enum: POST_STATUSES }).notNull().default('draft'),
    publishedAt: tz('published_at'),
    metaTitle: text('meta_title'),
    metaDescription: text('meta_description'),
    authorId: text('author_id'),
    updatedBy: text('updated_by'),
    ...lifecycle,
  },
  (t) => [
    foreignKey({
      name: 'fk_posts_cover_media_id',
      columns: [t.coverMediaId],
      foreignColumns: [media.id],
    }).onDelete('set null'),
    foreignKey({
      name: 'fk_posts_author_id',
      columns: [t.authorId],
      foreignColumns: [users.id],
    }).onDelete('set null'),
    foreignKey({
      name: 'fk_posts_updated_by',
      columns: [t.updatedBy],
      foreignColumns: [users.id],
    }).onDelete('set null'),
    uniqueIndex('uix_posts_slug')
      .on(t.slug)
      .where(sql`${t.deletedAt} is null`),
    index('idx_posts_status_published_at')
      .on(t.status, t.publishedAt.desc())
      .where(sql`${t.deletedAt} is null`),
    index('idx_posts_author_id').on(t.authorId),
    index('idx_posts_updated_by').on(t.updatedBy),
    index('idx_posts_cover_media_id').on(t.coverMediaId),
    check('chk_posts_status', sql.raw(`status in (${inList(POST_STATUSES)})`)),
    check('chk_posts_published_at', sql`${t.status} = 'draft' or ${t.publishedAt} is not null`),
    check('chk_posts_meta_title', sql`char_length(${t.metaTitle}) <= 60`),
    check('chk_posts_meta_description', sql`char_length(${t.metaDescription}) <= 160`),
  ]
)

export const taxonomies = blogSchema.table(
  'taxonomies',
  {
    ...id,
    type: text('type', { enum: TAXONOMY_TYPES }).notNull(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('uix_taxonomies_type_slug').on(t.type, t.slug),
    check('chk_taxonomies_type', sql.raw(`type in (${inList(TAXONOMY_TYPES)})`)),
  ]
)

export const postTaxonomies = blogSchema.table(
  'post_taxonomies',
  {
    postId: uuid('post_id').notNull(),
    taxonomyId: uuid('taxonomy_id').notNull(),
  },
  (t) => [
    foreignKey({
      name: 'fk_post_taxonomies_post_id',
      columns: [t.postId],
      foreignColumns: [posts.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_post_taxonomies_taxonomy_id',
      columns: [t.taxonomyId],
      foreignColumns: [taxonomies.id],
    }).onDelete('cascade'),
    primaryKey({ name: 'pk_post_taxonomies', columns: [t.postId, t.taxonomyId] }),
    index('idx_post_taxonomies_taxonomy_id').on(t.taxonomyId),
  ]
)

export const postProducts = blogSchema.table(
  'post_products',
  {
    postId: uuid('post_id').notNull(),
    productId: uuid('product_id').notNull(),
  },
  (t) => [
    foreignKey({
      name: 'fk_post_products_post_id',
      columns: [t.postId],
      foreignColumns: [posts.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_post_products_product_id',
      columns: [t.productId],
      foreignColumns: [products.id],
    }).onDelete('cascade'),
    primaryKey({ name: 'pk_post_products', columns: [t.postId, t.productId] }),
    index('idx_post_products_product_id').on(t.productId),
  ]
)

export type Post = typeof posts.$inferSelect
export type Taxonomy = typeof taxonomies.$inferSelect
