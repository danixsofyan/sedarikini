import { FaqList } from '@/components/site/faq-list'
import { HOME_FAQ } from './home-content'

export function FaqSection() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-14">
      <h2 className="text-2xl font-bold">Pertanyaan yang sering diajukan</h2>
      <FaqList items={HOME_FAQ} className="mt-6" />
    </section>
  )
}
