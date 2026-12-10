import { formatRupiah } from '@/lib/format'

export type StorefrontVariant = {
  variantId: string
  productId: string
  slug: string
  productName: string
  variantName: string
  sku: string
  summary: string | null
  category: string | null
  price: number
  compareAtPrice: number | null
  stockQty: number
  createdAt: string
  imageKeys: string[]
  soldCount: number
}

export type ProductGroup = {
  productId: string
  slug: string
  productName: string
  summary: string | null
  category: string | null
  imageKeys: string[]
  createdAt: string
  soldCount: number
  variants: StorefrontVariant[]
}

export type SortBy = 'popular' | 'newest' | 'price'

export const OTHER_CATEGORY = 'Lainnya'

export function groupProducts(rows: StorefrontVariant[]): ProductGroup[] {
  const byId = new Map<string, ProductGroup>()
  for (const row of rows) {
    let group = byId.get(row.productId)
    if (!group) {
      group = {
        productId: row.productId,
        slug: row.slug,
        productName: row.productName,
        summary: row.summary,
        category: row.category?.trim() || null,
        imageKeys: row.imageKeys,
        createdAt: row.createdAt,
        soldCount: row.soldCount,
        variants: [],
      }
      byId.set(row.productId, group)
    }
    group.variants.push(row)
  }
  return [...byId.values()]
}

export function groupByCategory(products: ProductGroup[]): [string, ProductGroup[]][] {
  const byCategory = new Map<string, ProductGroup[]>()
  for (const product of products) {
    const key = product.category ?? OTHER_CATEGORY
    byCategory.set(key, [...(byCategory.get(key) ?? []), product])
  }
  return [...byCategory.entries()].sort(([a], [b]) =>
    a === OTHER_CATEGORY ? 1 : b === OTHER_CATEGORY ? -1 : a.localeCompare(b, 'id')
  )
}

export function topCategories(
  rows: Pick<StorefrontVariant, 'productId' | 'category'>[],
  limit: number
) {
  const productsByCategory = new Map<string, Set<string>>()
  for (const row of rows) {
    const name = row.category?.trim()
    if (name)
      productsByCategory.set(name, (productsByCategory.get(name) ?? new Set()).add(row.productId))
  }
  return [...productsByCategory]
    .sort(([nameA, a], [nameB, b]) => b.size - a.size || nameA.localeCompare(nameB, 'id'))
    .slice(0, limit)
    .map(([name]) => name)
}

const minPrice = (product: ProductGroup) =>
  Math.min(...product.variants.map((variant) => variant.price))

const newestFirst = (a: ProductGroup, b: ProductGroup) => b.createdAt.localeCompare(a.createdAt)

export function sortProducts(list: ProductGroup[], sortBy: SortBy, priceAsc: boolean) {
  const sorted = [...list]
  if (sortBy === 'popular') sorted.sort((a, b) => b.soldCount - a.soldCount || newestFirst(a, b))
  if (sortBy === 'newest') sorted.sort(newestFirst)
  if (sortBy === 'price')
    sorted.sort((a, b) => (priceAsc ? minPrice(a) - minPrice(b) : minPrice(b) - minPrice(a)))
  return sorted
}

export const priceLabel = (product: ProductGroup) => formatRupiah(minPrice(product))

export function priceRangeLabel(product: ProductGroup) {
  const prices = product.variants.map((variant) => variant.price)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  return min === max ? formatRupiah(min) : `${formatRupiah(min)} – ${formatRupiah(max)}`
}

export function compareLabel(product: ProductGroup) {
  const cheapest = product.variants.reduce((a, b) => (a.price <= b.price ? a : b))
  return cheapest.compareAtPrice && cheapest.compareAtPrice > cheapest.price
    ? formatRupiah(cheapest.compareAtPrice)
    : null
}

export const totalStock = (product: ProductGroup) =>
  product.variants.reduce((sum, variant) => sum + variant.stockQty, 0)

export const singleVariant = (product: ProductGroup) =>
  product.variants.length === 1 ? (product.variants[0] ?? null) : null
