'use client'

import { Minus, Plus } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { useDialog } from './use-dialog'

export const CTA =
  'flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--sf-primary)] px-5 text-sm font-semibold text-[var(--sf-fg)] shadow-sm transition motion-safe:active:scale-[0.98] disabled:opacity-40'

export const BOTTOM_BAR =
  'fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-neutral-200 bg-white/95 p-3 backdrop-blur'

export function CheckoutLink({
  count,
  className = '',
  children,
}: {
  count: number
  className?: string
  children: ReactNode
}) {
  if (count > 0) {
    return (
      <Link href="/checkout" className={`${CTA} ${className}`}>
        {children}
      </Link>
    )
  }
  return (
    <button type="button" disabled className={`${CTA} ${className}`}>
      {children}
    </button>
  )
}

export function ProductThumb({
  src,
  name,
  className,
  sizes,
  priority = false,
}: {
  src: string | null
  name: string
  className: string
  sizes: string
  priority?: boolean
}) {
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-[var(--sf-light)] font-bold text-[var(--sf-primary)] ${className}`}
      >
        {name.charAt(0).toUpperCase()}
      </div>
    )
  }
  return (
    <div className={`relative overflow-hidden bg-neutral-100 ${className}`}>
      <Image src={src} alt={name} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  )
}

export function Sheet({
  label,
  onClose,
  children,
  z = 'z-40',
}: {
  label: string
  onClose: () => void
  children: ReactNode
  z?: string
}) {
  const ref = useDialog<HTMLDivElement>(onClose)
  return (
    <div className={`fixed inset-0 ${z} flex flex-col justify-end`}>
      <div aria-hidden className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="relative mx-auto flex max-h-[85vh] w-full max-w-md flex-col rounded-t-2xl bg-white outline-none"
      >
        {children}
      </div>
    </div>
  )
}

export function Stepper({
  value,
  max,
  onChange,
  label,
  min = 1,
}: {
  value: number
  max: number
  onChange: (value: number) => void
  label: string
  min?: number
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Kurangi ${label}`}
        className="flex size-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 disabled:opacity-30"
      >
        <Minus className="size-3.5" aria-hidden />
      </button>
      <span className="w-6 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Tambah ${label}`}
        className="flex size-8 items-center justify-center rounded-full bg-[var(--sf-primary)] text-[var(--sf-fg)] shadow-sm disabled:opacity-30"
      >
        <Plus className="size-3.5" aria-hidden />
      </button>
    </div>
  )
}
