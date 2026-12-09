import { z } from 'zod'
import { POST_STATUSES } from '@/core/schema/blog'
import { faqItem, nullableText, slug, uuid } from './common'

export const postInputSchema = z
  .object({
    title: z.string().trim().min(3).max(140),
    slug,
    excerpt: nullableText(300),
    contentMarkdown: z.string().max(100_000),
    faq: z.array(faqItem).max(20),
    status: z.enum(POST_STATUSES),
    publishedAt: z.coerce.date().nullable(),
    metaTitle: nullableText(60),
    metaDescription: nullableText(160),
    category: nullableText(60),
    tags: z.array(z.string().trim().min(1).max(40)).max(15),
    productIds: z.array(uuid).max(10),
  })
  .refine((post) => post.status === 'draft' || post.publishedAt !== null, {
    message: 'Tanggal terbit wajib diisi untuk artikel yang diterbitkan atau dijadwalkan.',
    path: ['publishedAt'],
  })

export type PostInput = z.infer<typeof postInputSchema>
