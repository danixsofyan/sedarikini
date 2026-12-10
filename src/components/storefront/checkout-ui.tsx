import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Step } from './use-checkout'

export const CHECKOUT_CTA =
  'inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--sf-primary)] px-5 text-sm font-semibold text-[var(--sf-fg)] shadow-sm transition active:scale-[0.98] disabled:opacity-50'

export function Card({
  icon,
  title,
  children,
}: {
  icon: ReactNode
  title: string
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-100">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-neutral-800">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  )
}

const STEPS = [
  ['address', 'Alamat'],
  ['summary', 'Ringkasan'],
  ['payment', 'Bayar'],
] as const

export function Steps({ step }: { step: Step }) {
  const current = STEPS.findIndex(([key]) => key === step)
  return (
    <ol className="flex items-center gap-2 text-xs font-medium">
      {STEPS.map(([key, label], index) => (
        <li key={key} className="flex flex-1 items-center gap-2">
          <span
            className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${index <= current ? 'bg-[var(--sf-primary)] text-[var(--sf-fg)]' : 'bg-neutral-200 text-neutral-600'}`}
          >
            {index < current ? <Check className="size-3.5" aria-hidden /> : index + 1}
          </span>
          <span className={index <= current ? 'text-neutral-900' : 'text-neutral-500'}>
            {label}
          </span>
        </li>
      ))}
    </ol>
  )
}
