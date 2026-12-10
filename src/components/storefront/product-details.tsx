import { FaqList } from '@/components/site/faq-list'
import type { FaqItem } from '@/lib/json-ld'

const SECTION = 'border-t border-neutral-100 pt-3'
const HEADING = 'text-sm font-semibold text-neutral-700'

function Specs({ specs }: { specs: [string, string][] }) {
  if (specs.length === 0) return null
  return (
    <section className={SECTION}>
      <h2 className={`mb-2 ${HEADING}`}>Spesifikasi</h2>
      <dl className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-white text-sm">
        {specs.map(([key, value]) => (
          <div key={key} className="grid grid-cols-3 gap-2 px-3 py-2">
            <dt className="font-medium text-neutral-700">{key}</dt>
            <dd className="col-span-2 text-neutral-600">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Description({ html, summary }: { html: string | null; summary: string | null }) {
  if (!html && !summary) return null
  return (
    <section className={SECTION}>
      <h2 className={`mb-1 ${HEADING}`}>Deskripsi</h2>
      {html ? (
        <div
          className="prose-content text-sm text-neutral-600"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <p className="text-sm leading-relaxed whitespace-pre-line text-neutral-600">{summary}</p>
      )}
    </section>
  )
}

function ProductFaq({ items }: { items: FaqItem[] }) {
  if (items.length === 0) return null
  return (
    <section className={SECTION}>
      <h2 className={`mb-2 ${HEADING}`}>Pertanyaan yang sering diajukan</h2>
      <FaqList items={items} tone="store" />
    </section>
  )
}

export function ProductDetails({
  specs,
  descriptionHtml,
  summary,
  faq,
}: {
  specs: [string, string][]
  descriptionHtml: string | null
  summary: string | null
  faq: FaqItem[]
}) {
  return (
    <>
      <Specs specs={specs} />
      <Description html={descriptionHtml} summary={summary} />
      <ProductFaq items={faq} />
    </>
  )
}
