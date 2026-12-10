import 'server-only'
import { cacheLife, cacheTag, revalidateTag } from 'next/cache'
import type { PostInput } from '@/core/validators/post'
import { AppError, isUniqueViolation } from '@/lib/errors'
import { renderMarkdown } from '@/lib/markdown'
import { auditRepository } from '../repositories/audit.repository'
import { postRepository } from '../repositories/post.repository'
import { removeMedia, storeImage } from './media.service'

export const POSTS_TAG = 'posts'
const postTag = (slug: string) => `post:${slug}`

export async function listPublicPosts() {
  'use cache'
  cacheLife('hours')
  cacheTag(POSTS_TAG)
  return postRepository.listPublic()
}

export async function getPublicPost(slug: string) {
  'use cache'
  cacheLife('hours')
  cacheTag(POSTS_TAG, postTag(slug))
  return postRepository.findPublicBySlug(slug)
}

export async function listPublicPostsFull() {
  'use cache'
  cacheLife('hours')
  cacheTag(POSTS_TAG)
  return postRepository.listAllPublicFull()
}

function toWrite(input: PostInput) {
  const { category, tags, productIds, ...post } = input
  return { ...post, contentHtml: renderMarkdown(post.contentMarkdown), category, tags, productIds }
}

function invalidate(...slugs: (string | null)[]) {
  revalidateTag(POSTS_TAG, 'max')
  for (const slug of slugs) if (slug) revalidateTag(postTag(slug), 'max')
}

async function guardSlug<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError('conflict', 'Slug sudah dipakai artikel lain.')
    throw error
  }
}

export async function createPost(actorId: string, input: PostInput) {
  const created = await guardSlug(() =>
    postRepository.create({ ...toWrite(input), authorId: actorId })
  )
  await auditRepository.record({
    actorId,
    action: 'post.create',
    entityType: 'post',
    entityId: created.id,
  })
  invalidate(created.slug)
  return created
}

export async function updatePost(actorId: string, id: string, input: PostInput) {
  const { previousSlug } = await guardSlug(() =>
    postRepository.update(id, { ...toWrite(input), updatedBy: actorId })
  )
  await auditRepository.record({ actorId, action: 'post.update', entityType: 'post', entityId: id })
  invalidate(previousSlug, input.slug)
}

export async function deletePost(actorId: string, id: string) {
  const deleted = await postRepository.softDelete(id, actorId)
  if (!deleted) throw new AppError('notFound', 'Artikel tidak ditemukan.')
  await auditRepository.record({ actorId, action: 'post.delete', entityType: 'post', entityId: id })
  invalidate(deleted.slug)
}

export async function setPostCover(actorId: string, id: string, file: File, alt: string) {
  const stored = await storeImage(file, alt, actorId)
  const before = await postRepository.setCover(id, stored.id, actorId)
  if (!before) {
    await removeMedia(stored.id)
    throw new AppError('notFound', 'Artikel tidak ditemukan.')
  }
  if (before.mediaId) await removeMedia(before.mediaId)
  await auditRepository.record({ actorId, action: 'post.cover', entityType: 'post', entityId: id })
  invalidate(before.slug)
}

export async function removePostCover(actorId: string, id: string) {
  const before = await postRepository.setCover(id, null, actorId)
  if (!before) throw new AppError('notFound', 'Artikel tidak ditemukan.')
  if (before.mediaId) await removeMedia(before.mediaId)
  await auditRepository.record({ actorId, action: 'post.cover', entityType: 'post', entityId: id })
  invalidate(before.slug)
}

export const listPostsForAdmin = () => postRepository.listForAdmin()
export const getPostForEdit = (id: string) => postRepository.findForEdit(id)
