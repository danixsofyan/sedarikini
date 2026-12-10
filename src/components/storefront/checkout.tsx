'use client'

import { ArrowLeft, Check, Loader2, MapPin, ReceiptText, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cart, cartTotal, useCart } from '@/components/site/cart-store'
import { trackEvent } from '@/components/site/pixels'
import { shippingCost } from '@/core/validators/checkout'
import { formatRupiah } from '@/lib/format'

type FieldError = { field: string; message: string }
type Step = 'alamat' | 'ringkasan'

// text-base (16px): smaller inputs make iOS Safari zoom the page on focus.
const INPUT =
  'h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base focus:border-[var(--sf-primary)] focus:outline-none'
const CTA =
  'inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--sf-primary)] px-5 text-sm font-semibold text-[var(--sf-fg)] shadow-sm transition active:scale-[0.98] disabled:opacity-50'

const FIELDS = [
  { name: 'name', label: 'Nama penerima', type: 'text', autoComplete: 'name', required: true },
  {
    name: 'phone',
    label: 'Nomor WhatsApp',
    type: 'tel',
    autoComplete: 'tel',
    required: true,
    placeholder: '081234567890',
  },
  { name: 'email', label: 'Email (opsional)', type: 'email', autoComplete: 'email' },
  {
    name: 'address',
    label: 'Alamat lengkap',
    type: 'textarea',
    autoComplete: 'street-address',
    required: true,
    placeholder: 'Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan',
  },
  {
    name: 'city',
    label: 'Kota/Kabupaten',
    type: 'text',
    autoComplete: 'address-level2',
    required: true,
  },
  {
    name: 'postalCode',
    label: 'Kode pos',
    type: 'text',
    autoComplete: 'postal-code',
    required: true,
    inputMode: 'numeric',
  },
  {
    name: 'note',
    label: 'Catatan untuk penjual (opsional)',
    type: 'textarea',
    autoComplete: 'off',
  },
] as const

type FieldName = (typeof FIELDS)[number]['name']
type Form = Record<FieldName, string>
const EMPTY_FORM = Object.fromEntries(FIELDS.map((field) => [field.name, ''])) as Form

function Card({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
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

function Steps({ step }: { step: Step }) {
  const items: [Step, string][] = [
    ['alamat', 'Alamat'],
    ['ringkasan', 'Ringkasan'],
  ]
  const current = items.findIndex(([key]) => key === step)
  return (
    <ol className="flex items-center gap-2 text-xs font-medium">
      {[...items, ['bayar', 'Bayar'] as const].map(([key, label], index) => (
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

/** Checkout in the Pebisnice storefront style: address, then summary, then Midtrans payment. */
export function Checkout({
  shippingFlatRate,
  freeShippingMinimum,
}: {
  shippingFlatRate: number
  freeShippingMinimum: number
}) {
  const lines = useCart()
  const [step, setStep] = useState<Step>('alamat')
  const [form, setForm] = useState<Form>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([])
  const idempotencyKey = useRef<string | null>(null)
  const tracked = useRef(false)
  const subtotal = cartTotal(lines)
  const shipping = shippingCost(subtotal, shippingFlatRate, freeShippingMinimum)

  useEffect(() => {
    if (tracked.current || lines.length === 0) return
    tracked.current = true
    trackEvent('InitiateCheckout', {
      content_ids: lines.map((line) => line.sku),
      num_items: lines.reduce((sum, line) => sum + line.qty, 0),
      value: subtotal,
      currency: 'IDR',
    })
  }, [lines, subtotal])

  if (lines.length === 0 && !submitting) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm text-neutral-600">Keranjang masih kosong.</p>
        <Link
          href="/products"
          className="mt-4 inline-flex h-11 items-center rounded-xl bg-[var(--sf-primary)] px-5 text-sm font-semibold text-[var(--sf-fg)]"
        >
          Pilih produk
        </Link>
      </div>
    )
  }

  const errorFor = (name: string) => fieldErrors.find((item) => item.field === name)?.message

  async function pay() {
    setSubmitting(true)
    setError(null)
    setFieldErrors([])
    idempotencyKey.current ??= crypto.randomUUID()
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          idempotencyKey: idempotencyKey.current,
          items: lines.map((line) => ({ variantId: line.variantId, qty: line.qty })),
        }),
      })
      const json = (await response.json()) as {
        data?: { code: string; redirectUrl: string | null }
        error?: { message: string; details?: FieldError[] }
      }
      if (!response.ok || !json.data) {
        const details = json.error?.details ?? []
        setFieldErrors(details)
        if (details.some((item) => FIELDS.some((field) => field.name === item.field)))
          setStep('alamat')
        throw new Error(json.error?.message ?? 'Pesanan gagal dibuat.')
      }
      cart.clear()
      window.location.assign(json.data.redirectUrl ?? `/orders/${json.data.code}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pesanan gagal dibuat.')
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4 p-4 pb-28">
      <Steps step={step} />

      {step === 'alamat' ? (
        <form
          id="alamat"
          onSubmit={(event) => {
            event.preventDefault()
            setStep('ringkasan')
            window.scrollTo({ top: 0 })
          }}
        >
          <Card
            icon={<MapPin className="size-4 text-[var(--sf-primary)]" aria-hidden />}
            title="Alamat pengiriman"
          >
            <div className="space-y-3">
              {FIELDS.map((field) => (
                <div key={field.name}>
                  <label
                    htmlFor={field.name}
                    className="block text-xs font-medium text-neutral-700"
                  >
                    {field.label}
                  </label>
                  {field.type === 'textarea' ? (
                    <textarea
                      id={field.name}
                      rows={3}
                      value={form[field.name]}
                      onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                      autoComplete={field.autoComplete}
                      required={'required' in field}
                      placeholder={'placeholder' in field ? field.placeholder : undefined}
                      className={`${INPUT} mt-1 h-auto py-2`}
                    />
                  ) : (
                    <input
                      id={field.name}
                      type={field.type}
                      value={form[field.name]}
                      onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                      autoComplete={field.autoComplete}
                      required={'required' in field}
                      inputMode={'inputMode' in field ? field.inputMode : undefined}
                      placeholder={'placeholder' in field ? field.placeholder : undefined}
                      className={`${INPUT} mt-1`}
                    />
                  )}
                  {errorFor(field.name) && (
                    <p className="mt-1 text-xs text-red-700">{errorFor(field.name)}</p>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </form>
      ) : (
        <>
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
              onClick={() => setStep('alamat')}
              className="mt-2 text-xs font-semibold text-[var(--sf-primary)] underline"
            >
              Ubah alamat
            </button>
          </Card>
          <Card
            icon={<ReceiptText className="size-4 text-[var(--sf-primary)]" aria-hidden />}
            title="Ringkasan pesanan"
          >
            <ul className="space-y-2 text-sm">
              {lines.map((line) => (
                <li key={line.variantId} className="flex justify-between gap-3">
                  <span className="min-w-0 text-neutral-700">
                    <span className="line-clamp-1">{line.productName}</span>
                    <span className="text-xs text-neutral-500">
                      {line.variantName} × {line.qty}
                    </span>
                  </span>
                  <span className="shrink-0 font-medium">
                    {formatRupiah(line.price * line.qty)}
                  </span>
                </li>
              ))}
            </ul>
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
          </Card>
          <p className="flex items-start gap-2 px-1 text-xs text-neutral-600">
            <ShieldCheck className="size-4 shrink-0 text-[var(--sf-primary)]" aria-hidden />
            Pembayaran diproses dengan aman oleh Midtrans melalui QRIS, transfer bank (virtual
            account), dompet digital, atau kartu.
          </p>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
        </>
      )}

      <div className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-neutral-200 bg-white/95 p-3 backdrop-blur">
        <div className="flex items-center gap-3">
          {step === 'alamat' ? (
            <Link
              href="/products"
              aria-label="Kembali ke produk"
              className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-700"
            >
              <ArrowLeft className="size-5" aria-hidden />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setStep('alamat')}
              aria-label="Kembali ke alamat"
              className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-700"
            >
              <ArrowLeft className="size-5" aria-hidden />
            </button>
          )}
          <div className="min-w-0">
            <span className="block text-[11px] text-neutral-600">Total</span>
            <span className="block text-base font-bold text-[var(--sf-primary)] tabular-nums">
              {formatRupiah(subtotal + shipping)}
            </span>
          </div>
          {step === 'alamat' ? (
            <button type="submit" form="alamat" className={CTA}>
              Lanjut
            </button>
          ) : (
            <button type="button" onClick={pay} disabled={submitting} className={CTA}>
              {submitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Bayar sekarang
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
