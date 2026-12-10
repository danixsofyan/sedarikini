import { Loader2, MapPin, ReceiptText, ShieldCheck, Truck } from 'lucide-react'
import type { CartLine } from '@/components/site/cart-store'
import { formatRupiah } from '@/lib/format'
import type { Form } from './checkout-fields'
import { Card } from './checkout-ui'
import type { ShippingOption, useCheckout } from './use-checkout'

type Shipping = ReturnType<typeof useCheckout>['shipping']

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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-neutral-600">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function Totals({ subtotal, option }: { subtotal: number; option: ShippingOption | null }) {
  const shipping = option ? option.price - option.discount : 0
  return (
    <dl className="mt-3 space-y-1 border-t border-neutral-100 pt-3 text-sm">
      <Row label="Subtotal" value={formatRupiah(subtotal)} />
      <Row
        label={option ? `Ongkos kirim ${option.name}` : 'Ongkos kirim'}
        value={option ? formatRupiah(option.price) : '–'}
      />
      {option && option.discount > 0 && (
        <Row label="Promo gratis ongkir" value={`−${formatRupiah(option.discount)}`} />
      )}
      <div className="flex justify-between text-base font-bold">
        <dt>Total</dt>
        <dd className="text-[var(--sf-primary)]">{formatRupiah(subtotal + shipping)}</dd>
      </div>
    </dl>
  )
}

function OptionLabel({ option }: { option: ShippingOption }) {
  const pay = option.price - option.discount
  return (
    <span className="flex flex-1 justify-between gap-3">
      <span>
        <span className="block font-medium text-neutral-900">{option.name}</span>
        {option.etd && <span className="text-xs text-neutral-500">Estimasi {option.etd}</span>}
      </span>
      <span className="text-right">
        {option.discount > 0 && (
          <span className="block text-xs text-neutral-400 line-through">
            {formatRupiah(option.price)}
          </span>
        )}
        <span className="font-semibold">{pay === 0 ? 'Gratis' : formatRupiah(pay)}</span>
      </span>
    </span>
  )
}

function ShippingOptions({ shipping }: { shipping: Shipping }) {
  return (
    <Card
      icon={<Truck className="size-4 text-[var(--sf-primary)]" aria-hidden />}
      title="Pengiriman"
    >
      {shipping.loading && (
        <p className="flex items-center gap-2 text-sm text-neutral-600">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Mengecek ongkir JNE…
        </p>
      )}
      {shipping.error && (
        <p role="alert" className="text-sm text-red-700">
          {shipping.error}
        </p>
      )}
      <div role="radiogroup" aria-label="Layanan pengiriman" className="space-y-2">
        {shipping.options.map((option) => (
          <label
            key={option.service}
            className="flex cursor-pointer items-center gap-3 rounded-lg border border-neutral-200 p-3 text-sm has-[:checked]:border-[var(--sf-primary)]"
          >
            <input
              type="radio"
              name="service"
              checked={shipping.selected?.service === option.service}
              onChange={() => shipping.setService(option.service)}
              className="accent-[var(--sf-primary)]"
            />
            <OptionLabel option={option} />
          </label>
        ))}
      </div>
    </Card>
  )
}

function ShippingTo({ form, onEdit }: { form: Form; onEdit: () => void }) {
  return (
    <Card
      icon={<MapPin className="size-4 text-[var(--sf-primary)]" aria-hidden />}
      title="Dikirim ke"
    >
      <p className="text-sm font-medium text-neutral-900">
        {form.name} · +62{form.phone}
      </p>
      <p className="mt-1 text-sm text-neutral-600">
        {form.address}, {form.areaLabel}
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
  shipping: Shipping
  error: string | null
  onEditAddress: () => void
}) {
  return (
    <>
      <ShippingTo form={form} onEdit={onEditAddress} />
      <ShippingOptions shipping={shipping} />
      <Card
        icon={<ReceiptText className="size-4 text-[var(--sf-primary)]" aria-hidden />}
        title="Ringkasan pesanan"
      >
        <OrderLines lines={lines} />
        <Totals subtotal={subtotal} option={shipping.selected} />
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
