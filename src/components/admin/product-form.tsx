import { getTranslations } from 'next-intl/server'
import { formatSpecLines } from '@/core/validators/product'
import { saveProductAction } from '@/app/admin/content-actions'
import { ActionForm } from './action-form'
import { FaqField, MarkdownField, SeoFields, SlugField, SummaryField } from './form-fields'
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

async function ProductBasics({ product }: { product?: ProductValues | undefined }) {
  const t = await getTranslations('products.form')
  const tc = await getTranslations('common')
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="label">
        {t('name')}
        <input name="name" defaultValue={product?.name} required className="input" />
      </label>
      <SlugField defaultValue={product?.slug} />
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
  )
}

async function ProductContent({ product }: { product?: ProductValues | undefined }) {
  const t = await getTranslations('products.form')
  return (
    <>
      <SummaryField label={t('summary')} name="summary" defaultValue={product?.summary ?? ''} />
      <MarkdownField
        label={t('description')}
        name="descriptionMarkdown"
        rows={10}
        defaultValue={product?.descriptionMarkdown}
      />
      <MarkdownField
        label={t('specs')}
        name="specs"
        rows={4}
        defaultValue={formatSpecLines(product?.specs ?? {})}
      />
      <FaqField label={t('faq')} faq={product?.faq ?? []} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SeoFields
          metaTitle={product?.metaTitle ?? ''}
          metaDescription={product?.metaDescription ?? ''}
        />
      </div>
    </>
  )
}

export async function ProductForm({ product }: { product?: ProductValues | undefined }) {
  const t = await getTranslations('products.form')
  return (
    <ActionForm action={saveProductAction} submitLabel={product ? t('save') : t('create')}>
      <input type="hidden" name="id" value={product?.id ?? ''} />
      <ProductBasics product={product} />
      <ProductContent product={product} />
      <VariantsEditor initial={product?.variants ?? []} />
    </ActionForm>
  )
}
