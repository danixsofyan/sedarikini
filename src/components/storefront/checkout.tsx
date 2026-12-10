'use client'

import { ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { shippingCost } from '@/core/validators/checkout'
import { formatRupiah } from '@/lib/format'
import { AddressForm } from './checkout-address'
import { isFormEmpty } from './checkout-fields'
import { CheckoutSummary } from './checkout-summary'
import { CHECKOUT_CTA, Steps } from './checkout-ui'
import { useCheckout } from './use-checkout'

const BACK =
  'flex size-12 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-700'

type CheckoutState = ReturnType<typeof useCheckout>

function EmptyCart() {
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

function BackButton({ state }: { state: CheckoutState }) {
  const router = useRouter()
  if (state.step === 'summary') {
    return (
      <button
        type="button"
        onClick={() => state.setStep('address')}
        aria-label="Kembali ke alamat"
        className={BACK}
      >
        <ArrowLeft className="size-5" aria-hidden />
      </button>
    )
  }
  function leave() {
    if (isFormEmpty(state.form) || window.confirm('Alamat yang sudah diisi akan hilang. Keluar?'))
      router.push('/products')
  }
  return (
    <button type="button" onClick={leave} aria-label="Kembali ke produk" className={BACK}>
      <ArrowLeft className="size-5" aria-hidden />
    </button>
  )
}

function CheckoutBar({ state, total }: { state: CheckoutState; total: number }) {
  return (
    <div className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-neutral-200 bg-white/95 p-3 backdrop-blur">
      <div className="flex items-center gap-3">
        <BackButton state={state} />
        <div className="min-w-0">
          <span className="block text-[11px] text-neutral-600">Total</span>
          <span className="block text-base font-bold text-[var(--sf-primary)] tabular-nums">
            {formatRupiah(total)}
          </span>
        </div>
        {state.step === 'address' ? (
          <button type="submit" form="address-form" className={CHECKOUT_CTA}>
            Lanjut
          </button>
        ) : (
          <button
            type="button"
            onClick={state.pay}
            disabled={state.submitting}
            className={CHECKOUT_CTA}
          >
            {state.submitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Bayar sekarang
          </button>
        )}
      </div>
    </div>
  )
}

export function Checkout({
  shippingFlatRate,
  freeShippingMinimum,
}: {
  shippingFlatRate: number
  freeShippingMinimum: number
}) {
  const state = useCheckout()
  const shipping = shippingCost(state.subtotal, shippingFlatRate, freeShippingMinimum)
  if (state.lines.length === 0 && !state.submitting) return <EmptyCart />
  return (
    <div className="space-y-4 p-4 pb-28">
      <Steps step={state.step} />
      {state.step === 'address' ? (
        <AddressForm
          form={state.form}
          fieldErrors={state.fieldErrors}
          onChange={state.setForm}
          onSubmit={() => {
            state.setStep('summary')
            window.scrollTo({ top: 0 })
          }}
        />
      ) : (
        <CheckoutSummary
          form={state.form}
          lines={state.lines}
          subtotal={state.subtotal}
          shipping={shipping}
          error={state.error}
          onEditAddress={() => state.setStep('address')}
        />
      )}
      <CheckoutBar state={state} total={state.subtotal + shipping} />
    </div>
  )
}
