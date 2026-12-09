import { getTranslations } from 'next-intl/server'
import { savePostAction } from '@/app/admin/content-actions'
import { formatFaqLines } from '@/core/validators/common'
import { ActionForm } from './action-form'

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

export async function PostForm({
  post,
  products,
}: {
  post?: PostValues
  products: { id: string; name: string }[]
}) {
  const t = await getTranslations('posts')
  const tc = await getTranslations('common')
  const category = post?.terms.find((term) => term.type === 'category')?.name ?? ''
  const tags =
    post?.terms
      .filter((term) => term.type === 'tag')
      .map((term) => term.name)
      .join(', ') ?? ''
  const linked = new Set(post?.linkedProducts.map((product) => product.id))
  return (
    <ActionForm action={savePostAction} submitLabel={post ? t('form.save') : t('form.create')}>
      <input type="hidden" name="id" value={post?.id ?? ''} />
      <label className="label">
        {t('form.title')}
        <input name="title" defaultValue={post?.title} required className="input" />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="label">
          {tc('slug')}
          <input
            name="slug"
            defaultValue={post?.slug}
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            className="input"
          />
        </label>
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
      <label className="label">
        {t('form.excerpt')}
        <textarea
          name="excerpt"
          rows={2}
          maxLength={300}
          defaultValue={post?.excerpt ?? ''}
          className="input"
        />
      </label>
      <label className="label">
        {t('form.content')}
        <textarea
          name="contentMarkdown"
          rows={18}
          defaultValue={post?.contentMarkdown}
          className="input font-mono"
        />
      </label>
      <label className="label">
        {t('form.faq')}
        <textarea
          name="faq"
          rows={6}
          defaultValue={formatFaqLines(post?.faq ?? [])}
          className="input font-mono"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">
          {tc('category')}
          <input name="category" defaultValue={category} className="input" />
        </label>
        <label className="label">
          {t('form.tags')}
          <input name="tags" defaultValue={tags} className="input" />
        </label>
        <label className="label">
          {tc('metaTitle')}
          <input
            name="metaTitle"
            maxLength={60}
            defaultValue={post?.metaTitle ?? ''}
            className="input"
          />
        </label>
        <label className="label">
          {tc('metaDescription')}
          <input
            name="metaDescription"
            maxLength={160}
            defaultValue={post?.metaDescription ?? ''}
            className="input"
          />
        </label>
      </div>
      {products.length > 0 && (
        <fieldset>
          <legend className="label">{t('form.relatedProducts')}</legend>
          <div className="mt-2 grid gap-1 sm:grid-cols-2">
            {products.map((product) => (
              <label key={product.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="productIds"
                  value={product.id}
                  defaultChecked={linked.has(product.id)}
                />
                {product.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </ActionForm>
  )
}
