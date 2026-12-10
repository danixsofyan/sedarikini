import { getTranslations } from 'next-intl/server'
import { formatFaqLines } from '@/core/validators/common'

export async function SlugField({ defaultValue }: { defaultValue?: string | undefined }) {
  const tc = await getTranslations('common')
  return (
    <label className="label">
      {tc('slug')}
      <input
        name="slug"
        defaultValue={defaultValue}
        required
        pattern="[a-z0-9]+(-[a-z0-9]+)*"
        className="input"
      />
    </label>
  )
}

export function MarkdownField({
  label,
  name,
  rows,
  defaultValue,
}: {
  label: string
  name: string
  rows: number
  defaultValue?: string | undefined
}) {
  return (
    <label className="label">
      {label}
      <textarea name={name} rows={rows} defaultValue={defaultValue} className="input font-mono" />
    </label>
  )
}

export function SummaryField({
  label,
  name,
  defaultValue,
}: {
  label: string
  name: string
  defaultValue: string
}) {
  return (
    <label className="label">
      {label}
      <textarea
        name={name}
        rows={2}
        maxLength={300}
        defaultValue={defaultValue}
        className="input"
      />
    </label>
  )
}

export function FaqField({
  label,
  faq,
}: {
  label: string
  faq: { question: string; answer: string }[]
}) {
  return <MarkdownField label={label} name="faq" rows={6} defaultValue={formatFaqLines(faq)} />
}

export async function SeoFields({
  metaTitle,
  metaDescription,
}: {
  metaTitle: string
  metaDescription: string
}) {
  const tc = await getTranslations('common')
  return (
    <>
      <label className="label">
        {tc('metaTitle')}
        <input name="metaTitle" maxLength={60} defaultValue={metaTitle} className="input" />
      </label>
      <label className="label">
        {tc('metaDescription')}
        <input
          name="metaDescription"
          maxLength={160}
          defaultValue={metaDescription}
          className="input"
        />
      </label>
    </>
  )
}
