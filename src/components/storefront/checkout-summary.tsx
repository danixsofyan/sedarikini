import { MapPin, ReceiptText, ShieldCheck } from 'lucide-react'
import type { CartLine } from '@/components/site/cart-store'
import { formatRupiah } from '@/lib/format'
import type { Form } from './checkout-fields'
import { Card } from './checkout-ui'

function OrderLines({ lines }: { lines: CartLine[] }) {
  return (
    <ul className="space-y-2 text-sm">
      {lines.map((line) => (
        <li key={line.variantId} className="flex justify-between gap-3">
          <span className="min-w-0 text-neutral-700">
            <span className="line-clamp-1">{line.productName}</span>
            <span className="text-xs text-neutral-500">
              {line.variantName} × {line.qty}
            </span>
          </span>
          <span className="shrink-0 font-medium">{formatRupiah(line.price * line.qty)}</span>
        </li>
      ))}
    </ul>
  )
}

function Totals({ subtotal, shipping }: { subtotal: number; shipping: number }) {
  return (
    <dl className="mt-3 space-y-1 border-t border-neutral-100 pt-3 text-sm">
      <div className="flex justify-between">
        <dt className="text-neutral-600">Subtotal</dt>
        <dd>{formatRupiah(subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-neutral-600">Ongkos kirim</dt>
        <dd>{shipping === 0 ? 'Gratis' : formatRupiah(shipping)}</dd>
      </div>
      <div className="flex justify-between text-base font-bold">
        <dt>Total</dt>
        <dd className="text-[var(--sf-primary)]">{formatRupiah(subtotal + shipping)}</dd>
      </div>
    </dl>
  )
}

function ShippingTo({ form, onEdit }: { form: Form; onEdit: () => void }) {
  return (
    <Card
      icon={<MapPin className="size-4 text-[var(--sf-primary)]" aria-hidden />}
      title="Dikirim ke"
    >
      <p className="text-sm font-medium text-neutral-900">
        {form.name} · {form.phone}
      </p>
      <p className="mt-1 text-sm text-neutral-600">
        {form.address}, {form.city} {form.postalCode}
      </p>
      <button
        type="button"
        onClick={onEdit}
        className="mt-2 text-xs font-semibold text-[var(--sf-primary)] underline"
      >
        Ubah alamat
      </button>
    </Card>
  )
}

export function CheckoutSummary({
  form,
  lines,
  subtotal,
  shipping,
  error,
  onEditAddress,
}: {
  form: Form
  lines: CartLine[]
  subtotal: number
  shipping: number
  error: string | null
  onEditAddress: () => void
}) {
  return (
    <>
      <ShippingTo form={form} onEdit={onEditAddress} />
      <Card
        icon={<ReceiptText className="size-4 text-[var(--sf-primary)]" aria-hidden />}
        title="Ringkasan pesanan"
      >
        <OrderLines lines={lines} />
        <Totals subtotal={subtotal} shipping={shipping} />
      </Card>
      <p className="flex items-start gap-2 px-1 text-xs text-neutral-600">
        <ShieldCheck className="size-4 shrink-0 text-[var(--sf-primary)]" aria-hidden />
        Pembayaran diproses dengan aman oleh Midtrans melalui QRIS, transfer bank (virtual account),
        dompet digital, atau kartu.
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </>
  )
}
