import { ArrowLeft } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { FaqList } from '@/components/site/faq-list'
import { formatDate } from '@/lib/format'
import type { FaqItem } from '@/lib/json-ld'
import { mediaUrl } from '@/lib/media-url'

type Term = { slug: string; name: string }

export function PostBreadcrumb({ category }: { category?: Term | undefined }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-ink/70">
      <Link
        href="/blog"
        className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 font-medium text-brand ring-1 ring-black/10 hover:bg-brand/5"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Semua artikel
      </Link>
      {category && <span>/ {category.name}</span>}
    </nav>
  )
}

export function PostMeta({
  slug,
  publishedAt,
  updatedAt,
}: {
  slug: string
  publishedAt: Date | null
  updatedAt: Date
}) {
  return (
    <p className="mt-2 text-sm text-ink/70">
      {publishedAt && <>Terbit {formatDate(publishedAt)} · </>}
      Diperbarui {formatDate(updatedAt)} ·{' '}
      <a href={`/blog/${slug}.md`} className="underline">
        Versi Markdown
      </a>
    </p>
  )
}

export function PostCover({ coverKey, title }: { coverKey: string; title: string }) {
  return (
    <div className="relative mt-6 aspect-[1.91/1] overflow-hidden rounded-2xl bg-cream">
      <Image
        src={mediaUrl(coverKey)}
        alt={title}
        fill
        priority
        sizes="(min-width: 768px) 720px, 100vw"
        className="object-cover"
      />
    </div>
  )
}

export function PostFaq({ items }: { items: FaqItem[] }) {
  if (items.length === 0) return null
  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold">Pertanyaan yang sering diajukan</h2>
      <FaqList items={items} className="mt-4" />
    </section>
  )
}

export function PostProducts({
  products,
}: {
  products: { id: string; slug: string; name: string }[]
}) {
  if (products.length === 0) return null
  return (
    <section className="mt-12 rounded-2xl bg-brand p-6 text-white">
      <h2 className="text-xl font-bold">Produk di artikel ini</h2>
      <ul className="mt-3 space-y-2">
        {products.map((product) => (
          <li key={product.id}>
            <Link href={`/products/${product.slug}`} className="text-lime underline">
              {product.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function PostTags({ tags }: { tags: Term[] }) {
  if (tags.length === 0) return null
  return (
    <p className="mt-8 flex flex-wrap gap-2 text-sm">
      {tags.map((tag) => (
        <span key={tag.slug} className="rounded-full bg-white px-3 py-1 ring-1 ring-black/10">
          #{tag.name}
        </span>
      ))}
    </p>
  )
}

export function BackToArticles() {
  return (
    <Link
      href="/blog"
      className="mt-10 inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Kembali ke semua artikel
    </Link>
  )
}
