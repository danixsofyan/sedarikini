'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { shippingCost } from '@/core/validators/checkout'
import { formatRupiah } from '@/lib/format'
import { cart, cartTotal, useCart } from './cart-store'
import { trackEvent } from './pixels'

type FieldError = { field: string; message: string }

const FIELDS = [
  { name: 'name', label: 'Nama penerima', type: 'text', autoComplete: 'name' },
  { name: 'phone', label: 'Nomor HP/WhatsApp', type: 'tel', autoComplete: 'tel' },
  { name: 'email', label: 'Email (opsional)', type: 'email', autoComplete: 'email' },
  { name: 'address', label: 'Alamat lengkap', type: 'textarea', autoComplete: 'street-address' },
  { name: 'city', label: 'Kota/Kabupaten', type: 'text', autoComplete: 'address-level2' },
  { name: 'postalCode', label: 'Kode pos', type: 'text', autoComplete: 'postal-code' },
  { name: 'note', label: 'Catatan (opsional)', type: 'textarea', autoComplete: 'off' },
] as const

export function CheckoutForm({
  shippingFlatRate,
  freeShippingMinimum,
}: {
  shippingFlatRate: number
  freeShippingMinimum: number
}) {
  const lines = useCart()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([])
  const idempotencyKey = useRef<string | null>(null)
  const subtotal = cartTotal(lines)
  const shipping = shippingCost(subtotal, shippingFlatRate, freeShippingMinimum)
  const tracked = useRef(false)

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

  if (lines.length === 0) {
    return (
      <p className="mt-6 text-ink/70">
        Keranjang kosong.{' '}
        <Link href="/products" className="font-semibold text-brand underline">
          Pilih produk dulu
        </Link>
      </p>
    )
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    setFieldErrors([])
    idempotencyKey.current ??= crypto.randomUUID()
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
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
        setFieldErrors(json.error?.details ?? [])
        throw new Error(json.error?.message ?? 'Pesanan gagal dibuat.')
      }
      cart.clear()
      window.location.assign(json.data.redirectUrl ?? `/orders/${json.data.code}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pesanan gagal dibuat.')
      setSubmitting(false)
    }
  }

  const errorFor = (name: string) => fieldErrors.find((item) => item.field === name)?.message

  return (
    <form onSubmit={submit} className="mt-6 grid gap-8 lg:grid-cols-[1fr_18rem]">
      <div className="space-y-4">
        {FIELDS.map((field) => (
          <div key={field.name}>
            <label htmlFor={field.name} className="block text-sm font-medium">
              {field.label}
            </label>
            {field.type === 'textarea' ? (
              <textarea
                id={field.name}
                name={field.name}
                rows={3}
                autoComplete={field.autoComplete}
                required={field.name === 'address'}
                className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2"
              />
            ) : (
              <input
                id={field.name}
                name={field.name}
                type={field.type}
                autoComplete={field.autoComplete}
                required={!['email', 'note'].includes(field.name)}
                inputMode={field.name === 'postalCode' ? 'numeric' : undefined}
                className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2"
              />
            )}
            {errorFor(field.name) && (
              <p className="mt-1 text-sm text-red-700">{errorFor(field.name)}</p>
            )}
          </div>
        ))}
      </div>
      <aside className="h-fit space-y-2 rounded-2xl bg-white p-5 ring-1 ring-black/5">
        <h2 className="font-semibold">Ringkasan</h2>
        <ul className="space-y-1 text-sm">
          {lines.map((line) => (
            <li key={line.variantId} className="flex justify-between gap-2">
              <span>
                {line.productName} ({line.variantName}) × {line.qty}
              </span>
              <span>{formatRupiah(line.price * line.qty)}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between border-t border-black/10 pt-2 text-sm">
          <span>Ongkos kirim</span>
          <span>{shipping === 0 ? 'Gratis' : formatRupiah(shipping)}</span>
        </p>
        <p className="flex justify-between text-lg font-bold">
          <span>Total</span>
          <span>{formatRupiah(subtotal + shipping)}</span>
        </p>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-brand px-6 py-3 font-semibold text-white disabled:opacity-50"
        >
          {submitting ? 'Memproses…' : 'Bayar sekarang'}
        </button>
        <p className="text-xs text-ink/70">
          Pembayaran diproses aman oleh Midtrans (QRIS, VA, e-wallet, kartu).
        </p>
      </aside>
    </form>
  )
}
