import 'server-only'
import { cacheLife, cacheTag, revalidateTag } from 'next/cache'
import { after } from 'next/server'
import type { ProductInput, StockAdjustment } from '@/core/validators/product'
import { db } from '@/lib/db'
import { AppError, isUniqueViolation } from '@/lib/errors'
import { renderMarkdown } from '@/lib/markdown'
import { auditRepository } from '../repositories/audit.repository'
import { inventoryRepository } from '../repositories/inventory.repository'
import { productRepository } from '../repositories/product.repository'
import { pushStockToChannels } from './channel-sync.service'
import { removeMedia, storeImage } from './media.service'

export const PRODUCTS_TAG = 'products'
const productTag = (slug: string) => `product:${slug}`

export async function listPublicProducts() {
  'use cache'
  cacheLife('minutes')
  cacheTag(PRODUCTS_TAG)
  return productRepository.listPublic()
}

export async function listStorefront() {
  'use cache'
  cacheLife('minutes')
  cacheTag(PRODUCTS_TAG)
  return productRepository.listStorefront()
}

export async function getPublicProduct(slug: string) {
  'use cache'
  cacheLife('minutes')
  cacheTag(PRODUCTS_TAG, productTag(slug))
  return productRepository.findPublicBySlug(slug)
}

export function invalidateProducts(...slugs: (string | null)[]) {
  revalidateTag(PRODUCTS_TAG, 'max')
  for (const slug of slugs) if (slug) revalidateTag(productTag(slug), 'max')
}

async function guardUnique<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (isUniqueViolation(error))
      throw new AppError('conflict', 'Slug produk atau SKU sudah dipakai.')
    throw error
  }
}

export async function createProduct(actorId: string, input: ProductInput) {
  const html = renderMarkdown(input.descriptionMarkdown)
  const created = await guardUnique(() => productRepository.create(input, actorId, html))
  await auditRepository.record({
    actorId,
    action: 'product.create',
    entityType: 'product',
    entityId: created.id,
  })
  invalidateProducts(created.slug)
  return created
}

export async function updateProduct(actorId: string, id: string, input: ProductInput) {
  const html = renderMarkdown(input.descriptionMarkdown)
  const { previousSlug } = await guardUnique(() =>
    productRepository.update(id, input, actorId, html)
  )
  await auditRepository.record({
    actorId,
    action: 'product.update',
    entityType: 'product',
    entityId: id,
  })
  invalidateProducts(previousSlug, input.slug)
}

export async function deleteProduct(actorId: string, id: string) {
  const deleted = await productRepository.softDelete(id, actorId)
  if (!deleted) throw new AppError('notFound', 'Produk tidak ditemukan.')
  await auditRepository.record({
    actorId,
    action: 'product.delete',
    entityType: 'product',
    entityId: id,
  })
  invalidateProducts(deleted.slug)
}

export async function addProductImage(actorId: string, productId: string, file: File, alt: string) {
  const stored = await storeImage(file, alt, actorId)
  await productRepository.addImage(productId, stored.id, alt)
  invalidateProducts(await productRepository.slugOf(productId))
}

export async function removeProductImage(productId: string, imageId: string) {
  const removed = await productRepository.removeImage(productId, imageId)
  if (removed) await removeMedia(removed.mediaId)
  invalidateProducts(await productRepository.slugOf(productId))
}

export async function adjustStock(actorId: string, input: StockAdjustment) {
  const result = await db.transaction((tx) =>
    inventoryRepository.move(tx, {
      variantId: input.variantId,
      ...(input.mode === 'set' ? { setTo: input.quantity } : { qtyChange: input.quantity }),
      reason: input.mode === 'set' ? 'adjustment' : input.quantity > 0 ? 'restock' : 'adjustment',
      note: input.note,
      actorId,
    })
  )
  if (result.changed) {
    invalidateProducts()
    after(() => pushStockToChannels([input.variantId]))
  }
  return result
}

export const stockHistory = (variantId: string) => inventoryRepository.history(variantId)
export const listProductsForAdmin = () => productRepository.listForAdmin()
export const getProductForEdit = (id: string) => productRepository.findForEdit(id)
export const listProductOptions = () => productRepository.listOptions()
