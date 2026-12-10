'use server'

import { revalidatePath } from 'next/cache'
import { getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { parseFaqLines, uuid } from '@/core/validators/common'
import { postInputSchema } from '@/core/validators/post'
import {
  parseSpecLines,
  productInputSchema,
  stockAdjustmentSchema,
} from '@/core/validators/product'
import { requireUser } from '@/server/auth/session'
import {
  addProductImage,
  adjustStock,
  createProduct,
  deleteProduct,
  removeProductImage,
  updateProduct,
} from '@/server/services/catalog.service'
import {
  createPost,
  deletePost,
  removePostCover,
  setPostCover,
  updatePost,
} from '@/server/services/post.service'
import { text, toActionState, type ActionState } from './action-state'

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

function productInput(formData: FormData) {
  return productInputSchema.parse({
    name: text(formData, 'name'),
    slug: text(formData, 'slug'),
    summary: text(formData, 'summary'),
    descriptionMarkdown: text(formData, 'descriptionMarkdown'),
    category: text(formData, 'category'),
    specs: parseSpecLines(text(formData, 'specs')),
    faq: parseFaqLines(text(formData, 'faq')),
    status: text(formData, 'status'),
    metaTitle: text(formData, 'metaTitle'),
    metaDescription: text(formData, 'metaDescription'),
    variants: parseJson(text(formData, 'variants')),
  })
}

export async function saveProductAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser('products:write')
  const id = text(formData, 'id')
  let createdId: string | null = null
  try {
    const input = productInput(formData)
    if (id) {
      await updateProduct(user.id, uuid.parse(id), input)
      revalidatePath(`/admin/products/${id}`)
      return { message: (await getTranslations('products'))('saved') }
    }
    createdId = (await createProduct(user.id, input)).id
  } catch (error) {
    return toActionState(error)
  }
  redirect(`/admin/products/${createdId}`)
}

export async function deleteProductAction(formData: FormData) {
  const user = await requireUser('products:write')
  await deleteProduct(user.id, uuid.parse(text(formData, 'id')))
  redirect('/admin/products')
}

export async function uploadProductImageAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser('products:write')
  try {
    const productId = uuid.parse(text(formData, 'productId'))
    const t = await getTranslations('products')
    const file = formData.get('file')
    if (!(file instanceof File)) return { error: t('imageRequired') }
    await addProductImage(user.id, productId, file, text(formData, 'alt').trim().slice(0, 200))
    revalidatePath(`/admin/products/${productId}`)
    return { message: t('imageAdded') }
  } catch (error) {
    return toActionState(error)
  }
}

export async function removeProductImageAction(formData: FormData) {
  await requireUser('products:write')
  const productId = uuid.parse(text(formData, 'productId'))
  await removeProductImage(productId, uuid.parse(text(formData, 'imageId')))
  revalidatePath(`/admin/products/${productId}`)
}

export async function adjustStockAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser('inventory:write')
  try {
    const input = stockAdjustmentSchema.parse({
      variantId: text(formData, 'variantId'),
      mode: text(formData, 'mode'),
      quantity: text(formData, 'quantity'),
      note: text(formData, 'note'),
    })
    const result = await adjustStock(user.id, input)
    revalidatePath(`/admin/products/${text(formData, 'productId')}`)
    const t = await getTranslations('products')
    return {
      message: result.changed ? t('stockNow', { qty: result.stockQty }) : t('stockUnchanged'),
    }
  } catch (error) {
    return toActionState(error)
  }
}

function postInput(formData: FormData) {
  const publishedAt = text(formData, 'publishedAt')
  return postInputSchema.parse({
    title: text(formData, 'title'),
    slug: text(formData, 'slug'),
    excerpt: text(formData, 'excerpt'),
    contentMarkdown: text(formData, 'contentMarkdown'),
    faq: parseFaqLines(text(formData, 'faq')),
    status: text(formData, 'status'),
    publishedAt: publishedAt ? new Date(`${publishedAt}:00+07:00`) : null,
    metaTitle: text(formData, 'metaTitle'),
    metaDescription: text(formData, 'metaDescription'),
    category: text(formData, 'category'),
    tags: text(formData, 'tags')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
    productIds: formData.getAll('productIds').map(String),
  })
}

export async function savePostAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser('posts:write')
  const id = text(formData, 'id')
  let createdId: string | null = null
  try {
    const input = postInput(formData)
    if (id) {
      await updatePost(user.id, uuid.parse(id), input)
      revalidatePath(`/admin/posts/${id}`)
      return { message: (await getTranslations('posts'))('saved') }
    }
    createdId = (await createPost(user.id, input)).id
  } catch (error) {
    return toActionState(error)
  }
  redirect(`/admin/posts/${createdId}`)
}

export async function deletePostAction(formData: FormData) {
  const user = await requireUser('posts:write')
  await deletePost(user.id, uuid.parse(text(formData, 'id')))
  redirect('/admin/posts')
}

export async function uploadPostCoverAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser('posts:write')
  try {
    const id = uuid.parse(text(formData, 'id'))
    const t = await getTranslations('posts')
    const file = formData.get('file')
    if (!(file instanceof File)) return { error: t('coverRequired') }
    await setPostCover(user.id, id, file, text(formData, 'alt').trim().slice(0, 200))
    revalidatePath(`/admin/posts/${id}`)
    return { message: t('coverSaved') }
  } catch (error) {
    return toActionState(error)
  }
}

export async function removePostCoverAction(formData: FormData) {
  const user = await requireUser('posts:write')
  const id = uuid.parse(text(formData, 'id'))
  await removePostCover(user.id, id)
  revalidatePath(`/admin/posts/${id}`)
}
