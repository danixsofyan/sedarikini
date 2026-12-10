import { Truck } from 'lucide-react'
import type { ShippingRules } from '@/core/validators/settings'
import { formatRupiah } from '@/lib/format'

/** One-line promo strip; renders nothing while the free-shipping promo is off. */
export function FreeShippingBanner({
  rules,
  className = '',
}: {
  rules: ShippingRules
  className?: string
}) {
  if (rules.freeShippingMinimum <= 0) return null
  const amount =
    rules.freeShippingMaximum > 0 ? ` hingga ${formatRupiah(rules.freeShippingMaximum)}` : ''
  return (
    <p
      className={`flex items-center justify-center gap-2 bg-lime px-4 py-2 text-center text-sm font-semibold text-brand ${className}`}
    >
      <Truck className="size-4 shrink-0" aria-hidden />
      <span>
        Gratis ongkir{amount} untuk belanja minimal {formatRupiah(rules.freeShippingMinimum)}
      </span>
    </p>
  )
}
