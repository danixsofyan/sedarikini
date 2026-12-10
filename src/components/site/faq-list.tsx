import type { FaqItem } from '@/lib/json-ld'
import { cn } from '@/lib/utils'

const TONES = {
  site: {
    list: 'space-y-3',
    item: 'rounded-xl bg-white p-4 ring-1 ring-black/5',
    question: 'cursor-pointer font-semibold',
    answer: 'mt-2 text-ink/80',
  },
  store: {
    list: 'space-y-2',
    item: 'rounded-xl border border-neutral-200 bg-white p-3 text-sm',
    question: 'cursor-pointer font-medium text-neutral-800',
    answer: 'mt-2 text-neutral-600',
  },
}

export function FaqList({
  items,
  tone = 'site',
  className,
}: {
  items: FaqItem[]
  tone?: keyof typeof TONES
  className?: string
}) {
  const style = TONES[tone]
  return (
    <div className={cn(style.list, className)}>
      {items.map((item) => (
        <details key={item.question} className={style.item}>
          <summary className={style.question}>{item.question}</summary>
          <p className={style.answer}>{item.answer}</p>
        </details>
      ))}
    </div>
  )
}
