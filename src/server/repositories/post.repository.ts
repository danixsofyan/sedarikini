import 'server-only'
import { and, desc, eq, inArray, isNull, lte, ne, sql } from 'drizzle-orm'
import { media, postProducts, posts, postTaxonomies, products, taxonomies } from '@/core/schema'
import { db } from '@/lib/db'
import { slugify } from '@/lib/format'

type Executor = Parameters<Parameters<typeof db.transaction>[0]>[0]

export type PostWrite = {
  title: string
  slug: string
  excerpt: string | null
  contentMarkdown: string
  contentHtml: string
  faq: { question: string; answer: string }[]
  status: 'draft' | 'scheduled' | 'published'
  publishedAt: Date | null
  metaTitle: string | null
  metaDescription: string | null
}

const isPublic = and(
  isNull(posts.deletedAt),
  ne(posts.status, 'draft'),
  lte(posts.publishedAt, sql`now()`)
)

async function upsertTaxonomy(tx: Executor, type: 'category' | 'tag', name: string) {
  const [row] = await tx
    .insert(taxonomies)
    .values({ type, name, slug: slugify(name) })
    .onConflictDoUpdate({ target: [taxonomies.type, taxonomies.slug], set: { name } })
    .returning({ id: taxonomies.id })
  return row!.id
}

async function replaceRelations(
  tx: Executor,
  postId: string,
  input: { category: string | null; tags: string[]; productIds: string[] }
) {
  await tx.delete(postTaxonomies).where(eq(postTaxonomies.postId, postId))
  await tx.delete(postProducts).where(eq(postProducts.postId, postId))
  const taxonomyIds = [
    ...(input.category ? [await upsertTaxonomy(tx, 'category', input.category)] : []),
    ...(await Promise.all(input.tags.map((tag) => upsertTaxonomy(tx, 'tag', tag)))),
  ]
  const uniqueTaxonomies = [...new Set(taxonomyIds)]
  if (uniqueTaxonomies.length > 0) {
    await tx
      .insert(postTaxonomies)
      .values(uniqueTaxonomies.map((taxonomyId) => ({ postId, taxonomyId })))
  }
  if (input.productIds.length > 0) {
    await tx
      .insert(postProducts)
      .values(input.productIds.map((productId) => ({ postId, productId })))
  }
}

async function relationsFor(postIds: string[]) {
  if (postIds.length === 0) return { terms: [], linkedProducts: [] }
  const [terms, linkedProducts] = await Promise.all([
    db
      .select({
        postId: postTaxonomies.postId,
        type: taxonomies.type,
        name: taxonomies.name,
        slug: taxonomies.slug,
      })
      .from(postTaxonomies)
      .innerJoin(taxonomies, eq(taxonomies.id, postTaxonomies.taxonomyId))
      .where(inArray(postTaxonomies.postId, postIds)),
    db
      .select({
        postId: postProducts.postId,
        id: products.id,
        name: products.name,
        slug: products.slug,
      })
      .from(postProducts)
      .innerJoin(products, eq(products.id, postProducts.productId))
      .where(
        and(
          inArray(postProducts.postId, postIds),
          isNull(products.deletedAt),
          eq(products.status, 'active')
        )
      ),
  ])
  return { terms, linkedProducts }
}

// The uploaded cover, or else the first photo of the first related product that is on sale.
const coverKey = sql<string | null>`coalesce(
  (select m.storage_key from core.media m where m.id = posts.cover_media_id),
  (select m.storage_key from blog.post_products pp
    join store.products p on p.id = pp.product_id and p.deleted_at is null and p.status = 'active'
    join store.product_images i on i.product_id = p.id
    join core.media m on m.id = i.media_id
    where pp.post_id = posts.id
    order by p.created_at, i.sort_order, i.created_at limit 1))`

const listColumns = {
  id: posts.id,
  slug: posts.slug,
  title: posts.title,
  excerpt: posts.excerpt,
  status: posts.status,
  publishedAt: posts.publishedAt,
  updatedAt: posts.updatedAt,
  coverKey,
}

export const postRepository = {
  listPublic(limit = 50) {
    return db
      .select(listColumns)
      .from(posts)
      .where(isPublic)
      .orderBy(desc(posts.publishedAt))
      .limit(limit)
  },

  async findPublicBySlug(slug: string) {
    const post = await db.query.posts.findFirst({ where: and(isPublic, eq(posts.slug, slug)) })
    if (!post) return null
    const [{ terms, linkedProducts }, [cover]] = await Promise.all([
      relationsFor([post.id]),
      db.select({ coverKey }).from(posts).where(eq(posts.id, post.id)),
    ])
    return { ...post, coverKey: cover?.coverKey ?? null, terms, linkedProducts }
  },

  listAllPublicFull() {
    return db.query.posts.findMany({ where: isPublic, orderBy: desc(posts.publishedAt) })
  },

  listForAdmin() {
    return db
      .select(listColumns)
      .from(posts)
      .where(isNull(posts.deletedAt))
      .orderBy(desc(posts.updatedAt))
      .limit(200)
  },

  async findForEdit(id: string) {
    const post = await db.query.posts.findFirst({
      where: and(eq(posts.id, id), isNull(posts.deletedAt)),
    })
    if (!post) return null
    const [{ terms, linkedProducts }, [cover]] = await Promise.all([
      relationsFor([id]),
      db
        .select({ key: media.storageKey })
        .from(posts)
        .innerJoin(media, eq(media.id, posts.coverMediaId))
        .where(eq(posts.id, id)),
    ])
    return { ...post, uploadedCoverKey: cover?.key ?? null, terms, linkedProducts }
  },

  /** Points the post at a new cover and returns the media it replaced, for cleanup. */
  async setCover(id: string, mediaId: string | null, actorId: string) {
    return db.transaction(async (tx) => {
      const [before] = await tx
        .select({ mediaId: posts.coverMediaId, slug: posts.slug })
        .from(posts)
        .where(and(eq(posts.id, id), isNull(posts.deletedAt)))
        .for('update')
      if (!before) return null
      await tx
        .update(posts)
        .set({ coverMediaId: mediaId, updatedBy: actorId })
        .where(eq(posts.id, id))
      return before
    })
  },

  async create(
    input: PostWrite & {
      authorId: string
      category: string | null
      tags: string[]
      productIds: string[]
    }
  ) {
    return db.transaction(async (tx) => {
      const { category, tags, productIds, ...values } = input
      const [row] = await tx
        .insert(posts)
        .values({ ...values, updatedBy: input.authorId })
        .returning({ id: posts.id, slug: posts.slug })
      await replaceRelations(tx, row!.id, { category, tags, productIds })
      return row!
    })
  },

  async update(
    id: string,
    input: PostWrite & {
      updatedBy: string
      category: string | null
      tags: string[]
      productIds: string[]
    }
  ) {
    return db.transaction(async (tx) => {
      const { category, tags, productIds, ...values } = input
      const [before] = await tx.select({ slug: posts.slug }).from(posts).where(eq(posts.id, id))
      await tx
        .update(posts)
        .set(values)
        .where(and(eq(posts.id, id), isNull(posts.deletedAt)))
      await replaceRelations(tx, id, { category, tags, productIds })
      return { previousSlug: before?.slug ?? null }
    })
  },

  async softDelete(id: string, actorId: string) {
    const [row] = await db
      .update(posts)
      .set({ deletedAt: sql`now()`, updatedBy: actorId })
      .where(and(eq(posts.id, id), isNull(posts.deletedAt)))
      .returning({ slug: posts.slug })
    return row ?? null
  },
}
