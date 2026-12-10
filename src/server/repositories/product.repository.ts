import 'server-only'
import { and, asc, desc, eq, ilike, inArray, isNull, notInArray, or, sql } from 'drizzle-orm'
import { productImages, products, productVariants } from '@/core/schema'
import type { ProductInput } from '@/core/validators/product'
import { db } from '@/lib/db'

const liveVariant = and(isNull(productVariants.deletedAt), eq(productVariants.isActive, true))

const summaryColumns = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  summary: products.summary,
  category: products.category,
  status: products.status,
  updatedAt: products.updatedAt,
  minPrice: sql<number>`(select min(v.price) from store.product_variants v
    where v.product_id = products.id and v.deleted_at is null and v.is_active)`.mapWith(Number),
  maxCompareAtPrice: sql<
    number | null
  >`(select max(v.compare_at_price) from store.product_variants v
    where v.product_id = products.id and v.deleted_at is null and v.is_active)`.mapWith(Number),
  totalStock: sql<number>`coalesce((select sum(v.stock_qty) from store.product_variants v
    where v.product_id = products.id and v.deleted_at is null and v.is_active), 0)`.mapWith(Number),
  imageKey: sql<string | null>`(select m.storage_key from store.product_images i
    join core.media m on m.id = i.media_id where i.product_id = products.id
    order by i.sort_order, i.created_at limit 1)`,
}

async function detail(where: ReturnType<typeof and>, onlyLiveVariants: boolean) {
  const product = await db.query.products.findFirst({ where })
  if (!product) return null
  const [variants, images] = await Promise.all([
    db
      .select()
      .from(productVariants)
      .where(
        and(
          eq(productVariants.productId, product.id),
          onlyLiveVariants ? liveVariant : isNull(productVariants.deletedAt)
        )
      )
      .orderBy(asc(productVariants.sortOrder), asc(productVariants.createdAt)),
    db
      .select({
        id: productImages.id,
        alt: productImages.alt,
        sortOrder: productImages.sortOrder,
        storageKey: sql<string>`(select storage_key from core.media cm where cm.id = product_images.media_id)`,
      })
      .from(productImages)
      .where(eq(productImages.productId, product.id))
      .orderBy(asc(productImages.sortOrder), asc(productImages.createdAt)),
  ])
  return { ...product, variants, images }
}

type Executor = Parameters<Parameters<typeof db.transaction>[0]>[0]

async function syncVariants(tx: Executor, productId: string, variants: ProductInput['variants']) {
  const keptIds = variants.flatMap((variant) => (variant.id ? [variant.id] : []))
  await tx
    .update(productVariants)
    .set({ deletedAt: sql`now()`, isActive: false })
    .where(
      and(
        eq(productVariants.productId, productId),
        isNull(productVariants.deletedAt),
        keptIds.length > 0 ? notInArray(productVariants.id, keptIds) : undefined
      )
    )
  for (const [sortOrder, { id, ...variant }] of variants.entries()) {
    const values = { ...variant, sku: variant.sku.toUpperCase(), sortOrder }
    if (id) {
      await tx
        .update(productVariants)
        .set(values)
        .where(and(eq(productVariants.id, id), eq(productVariants.productId, productId)))
    } else {
      await tx.insert(productVariants).values({ ...values, productId })
    }
  }
}

export const productRepository = {
  listPublic() {
    return (
      db
        .select(summaryColumns)
        .from(products)
        .where(and(isNull(products.deletedAt), eq(products.status, 'active')))
        // Products that can be bought come first; sold-out ones stay listed for search, at the end.
        .orderBy(desc(sql`${summaryColumns.totalStock} > 0`), desc(products.createdAt))
    )
  },

  /**
   * One row per sellable variant of every active product with stock, for the storefront catalog.
   * Product-level fields repeat on each row; the client groups them back into products.
   */
  listStorefront() {
    return db
      .select({
        variantId: productVariants.id,
        productId: products.id,
        slug: products.slug,
        productName: products.name,
        variantName: productVariants.name,
        sku: productVariants.sku,
        summary: products.summary,
        category: products.category,
        price: productVariants.price,
        compareAtPrice: productVariants.compareAtPrice,
        stockQty: productVariants.stockQty,
        createdAt: products.createdAt,
        imageKeys: sql<
          string[]
        >`coalesce((select array_agg(m.storage_key order by i.sort_order, i.created_at)
          from store.product_images i join core.media m on m.id = i.media_id
          where i.product_id = ${products.id}), '{}')`,
        soldCount: sql<number>`coalesce((select sum(oi.qty) from store.order_items oi
          join store.product_variants pv on pv.id = oi.variant_id
          join store.orders o on o.id = oi.order_id
          where pv.product_id = ${products.id}
            and o.status in ('paid', 'processing', 'shipped', 'completed')), 0)`.mapWith(Number),
      })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(
        and(
          liveVariant,
          isNull(products.deletedAt),
          eq(products.status, 'active'),
          sql`${summaryColumns.totalStock} > 0`
        )
      )
      .orderBy(
        desc(products.createdAt),
        asc(productVariants.sortOrder),
        asc(productVariants.createdAt)
      )
  },

  findPublicBySlug(slug: string) {
    return detail(
      and(eq(products.slug, slug), eq(products.status, 'active'), isNull(products.deletedAt)),
      true
    )
  },

  listForAdmin() {
    return db
      .select(summaryColumns)
      .from(products)
      .where(isNull(products.deletedAt))
      .orderBy(desc(products.updatedAt))
  },

  findForEdit(id: string) {
    return detail(and(eq(products.id, id), isNull(products.deletedAt)), false)
  },

  listOptions() {
    return db
      .select({ id: products.id, name: products.name })
      .from(products)
      .where(isNull(products.deletedAt))
      .orderBy(asc(products.name))
  },

  async create(input: ProductInput, actorId: string, descriptionHtml: string) {
    return db.transaction(async (tx) => {
      const { variants, ...product } = input
      const [row] = await tx
        .insert(products)
        .values({ ...product, descriptionHtml, createdBy: actorId, updatedBy: actorId })
        .returning({ id: products.id, slug: products.slug })
      await syncVariants(tx, row!.id, variants)
      return row!
    })
  },

  async update(id: string, input: ProductInput, actorId: string, descriptionHtml: string) {
    return db.transaction(async (tx) => {
      const { variants, ...product } = input
      const [before] = await tx
        .select({ slug: products.slug })
        .from(products)
        .where(eq(products.id, id))
      await tx
        .update(products)
        .set({ ...product, descriptionHtml, updatedBy: actorId })
        .where(and(eq(products.id, id), isNull(products.deletedAt)))
      await syncVariants(tx, id, variants)
      return { previousSlug: before?.slug ?? null }
    })
  },

  async softDelete(id: string, actorId: string) {
    const [row] = await db
      .update(products)
      .set({ deletedAt: sql`now()`, status: 'archived', updatedBy: actorId })
      .where(and(eq(products.id, id), isNull(products.deletedAt)))
      .returning({ slug: products.slug })
    return row ?? null
  },

  async addImage(productId: string, mediaId: string, alt: string) {
    const [{ next } = { next: 0 }] = await db
      .select({
        next: sql<number>`coalesce(max(${productImages.sortOrder}) + 1, 0)`.mapWith(Number),
      })
      .from(productImages)
      .where(eq(productImages.productId, productId))
    await db.insert(productImages).values({ productId, mediaId, alt, sortOrder: next })
  },

  async removeImage(productId: string, imageId: string) {
    const [row] = await db
      .delete(productImages)
      .where(and(eq(productImages.id, imageId), eq(productImages.productId, productId)))
      .returning({ mediaId: productImages.mediaId })
    return row ?? null
  },

  async slugOf(id: string) {
    const [row] = await db.select({ slug: products.slug }).from(products).where(eq(products.id, id))
    return row?.slug ?? null
  },

  search(query: string, limit = 5) {
    const pattern = `%${query.replace(/[%_\\]/g, '\\$&')}%`
    return db
      .select(summaryColumns)
      .from(products)
      .where(
        and(
          isNull(products.deletedAt),
          eq(products.status, 'active'),
          or(
            ilike(products.name, pattern),
            ilike(products.summary, pattern),
            ilike(products.category, pattern),
            ilike(products.descriptionMarkdown, pattern)
          )
        )
      )
      .limit(limit)
  },

  variantsByIds(ids: string[]) {
    if (ids.length === 0) return Promise.resolve([])
    return db
      .select({
        id: productVariants.id,
        sku: productVariants.sku,
        name: productVariants.name,
        price: productVariants.price,
        stockQty: productVariants.stockQty,
        weightGrams: productVariants.weightGrams,
        productId: products.id,
        productName: products.name,
        productSlug: products.slug,
      })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(
        and(
          inArray(productVariants.id, ids),
          liveVariant,
          eq(products.status, 'active'),
          isNull(products.deletedAt)
        )
      )
  },

  stockOverview() {
    return db
      .select({
        variantId: productVariants.id,
        sku: productVariants.sku,
        variantName: productVariants.name,
        stockQty: productVariants.stockQty,
        productId: products.id,
        productName: products.name,
      })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(and(isNull(productVariants.deletedAt), isNull(products.deletedAt)))
      .orderBy(asc(products.name), asc(productVariants.sortOrder))
  },
}
