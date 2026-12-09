import { getTranslations } from 'next-intl/server'
import { formatFaqLines } from '@/core/validators/common'
import { formatSpecLines } from '@/core/validators/product'
import { saveProductAction } from '@/app/admin/content-actions'
import { ActionForm } from './action-form'
import { VariantsEditor, type VariantRow } from './variants-editor'

type ProductValues = {
  id: string
  name: string
  slug: string
  summary: string | null
  descriptionMarkdown: string
  category: string | null
  specs: Record<string, string>
  faq: { question: string; answer: string }[]
  status: 'draft' | 'active' | 'archived'
  metaTitle: string | null
  metaDescription: string | null
  variants: VariantRow[]
}

export async function ProductForm({ product }: { product?: ProductValues }) {
  const t = await getTranslations('products.form')
  const tc = await getTranslations('common')
  return (
    <ActionForm action={saveProductAction} submitLabel={product ? t('save') : t('create')}>
      <input type="hidden" name="id" value={product?.id ?? ''} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">
          {t('name')}
          <input name="name" defaultValue={product?.name} required className="input" />
        </label>
        <label className="label">
          {tc('slug')}
          <input
            name="slug"
            defaultValue={product?.slug}
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            className="input"
          />
        </label>
        <label className="label">
          {tc('category')}
          <input name="category" defaultValue={product?.category ?? ''} className="input" />
        </label>
        <label className="label">
          {tc('status')}
          <select name="status" defaultValue={product?.status ?? 'draft'} className="input">
            <option value="draft">{tc('draft')}</option>
            <option value="active">{t('statusActive')}</option>
            <option value="archived">{t('statusArchived')}</option>
          </select>
        </label>
      </div>
      <label className="label">
        {t('summary')}
        <textarea
          name="summary"
          rows={2}
          maxLength={300}
          defaultValue={product?.summary ?? ''}
          className="input"
        />
      </label>
      <label className="label">
        {t('description')}
        <textarea
          name="descriptionMarkdown"
          rows={10}
          defaultValue={product?.descriptionMarkdown}
          className="input font-mono"
        />
      </label>
      <label className="label">
        {t('specs')}
        <textarea
          name="specs"
          rows={4}
          defaultValue={formatSpecLines(product?.specs ?? {})}
          className="input font-mono"
        />
      </label>
      <label className="label">
        {t('faq')}
        <textarea
          name="faq"
          rows={6}
          defaultValue={formatFaqLines(product?.faq ?? [])}
          className="input font-mono"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">
          {tc('metaTitle')}
          <input
            name="metaTitle"
            maxLength={60}
            defaultValue={product?.metaTitle ?? ''}
            className="input"
          />
        </label>
        <label className="label">
          {tc('metaDescription')}
          <input
            name="metaDescription"
            maxLength={160}
            defaultValue={product?.metaDescription ?? ''}
            className="input"
          />
        </label>
      </div>
      <VariantsEditor initial={product?.variants ?? []} />
    </ActionForm>
  )
}
