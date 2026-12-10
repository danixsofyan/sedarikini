import { getTranslations } from 'next-intl/server'
import { savePostAction } from '@/app/admin/content-actions'
import { ActionForm } from './action-form'
import { FaqField, MarkdownField, SeoFields, SlugField, SummaryField } from './form-fields'

type PostValues = {
  id: string
  title: string
  slug: string
  excerpt: string | null
  contentMarkdown: string
  faq: { question: string; answer: string }[]
  status: 'draft' | 'scheduled' | 'published'
  publishedAt: Date | null
  metaTitle: string | null
  metaDescription: string | null
  terms: { type: string; name: string }[]
  linkedProducts: { id: string }[]
}

const jakartaInput = (value: Date) =>
  new Date(value.getTime() + 7 * 3_600_000).toISOString().slice(0, 16)

async function PublishingFields({ post }: { post?: PostValues | undefined }) {
  const t = await getTranslations('posts')
  const tc = await getTranslations('common')
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <SlugField defaultValue={post?.slug} />
      <label className="label">
        {tc('status')}
        <select name="status" defaultValue={post?.status ?? 'draft'} className="input">
          <option value="draft">{t('status.draft')}</option>
          <option value="scheduled">{t('status.scheduled')}</option>
          <option value="published">{t('status.published')}</option>
        </select>
      </label>
      <label className="label">
        {t('form.publishedAt')}
        <input
          name="publishedAt"
          type="datetime-local"
          defaultValue={post?.publishedAt ? jakartaInput(post.publishedAt) : ''}
          className="input"
        />
      </label>
    </div>
  )
}

async function TaxonomyFields({ post }: { post?: PostValues | undefined }) {
  const t = await getTranslations('posts')
  const tc = await getTranslations('common')
  const category = post?.terms.find((term) => term.type === 'category')?.name ?? ''
  const tags =
    post?.terms
      .filter((term) => term.type === 'tag')
      .map((term) => term.name)
      .join(', ') ?? ''
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="label">
        {tc('category')}
        <input name="category" defaultValue={category} className="input" />
      </label>
      <label className="label">
        {t('form.tags')}
        <input name="tags" defaultValue={tags} className="input" />
      </label>
      <SeoFields metaTitle={post?.metaTitle ?? ''} metaDescription={post?.metaDescription ?? ''} />
    </div>
  )
}

async function RelatedProducts({
  products,
  linkedIds,
}: {
  products: { id: string; name: string }[]
  linkedIds: string[]
}) {
  const t = await getTranslations('posts')
  if (products.length === 0) return null
  return (
    <fieldset>
      <legend className="label">{t('form.relatedProducts')}</legend>
      <div className="mt-2 grid gap-1 sm:grid-cols-2">
        {products.map((product) => (
          <label key={product.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="productIds"
              value={product.id}
              defaultChecked={linkedIds.includes(product.id)}
            />
            {product.name}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export async function PostForm({
  post,
  products,
}: {
  post?: PostValues
  products: { id: string; name: string }[]
}) {
  const t = await getTranslations('posts')
  return (
    <ActionForm action={savePostAction} submitLabel={post ? t('form.save') : t('form.create')}>
      <input type="hidden" name="id" value={post?.id ?? ''} />
      <label className="label">
        {t('form.title')}
        <input name="title" defaultValue={post?.title} required className="input" />
      </label>
      <PublishingFields post={post} />
      <SummaryField label={t('form.excerpt')} name="excerpt" defaultValue={post?.excerpt ?? ''} />
      <MarkdownField
        label={t('form.content')}
        name="contentMarkdown"
        rows={18}
        defaultValue={post?.contentMarkdown}
      />
      <FaqField label={t('form.faq')} faq={post?.faq ?? []} />
      <TaxonomyFields post={post} />
      <RelatedProducts
        products={products}
        linkedIds={post?.linkedProducts.map((product) => product.id) ?? []}
      />
    </ActionForm>
  )
}
