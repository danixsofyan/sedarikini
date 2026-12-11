'use client'

import { ArrowLeft, Loader2, ShoppingBag } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback } from 'react'
import { formatRupiah } from '@/lib/format'
import { AddressForm } from './checkout-address'
import { isFormEmpty } from './checkout-fields'
import { CheckoutSummary } from './checkout-summary'
import { SignInGate, SignedIn, useBuyer, type Buyer } from './google-sign-in'
import { Steps } from './checkout-ui'
import { BOTTOM_BAR, CTA } from './ui'
import { useConfirm } from '@/components/ui/use-confirm'
import { StoreHeader } from './store-header'
import { TabBar } from './tab-bar'
import { useCheckout } from './use-checkout'

const BACK =
  'flex size-12 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-700'

type CheckoutState = ReturnType<typeof useCheckout>

const LEAVE = {
  title: 'Keluar dari pembayaran?',
  description: 'Alamat yang sudah diisi akan hilang.',
  confirmLabel: 'Keluar',
  cancelLabel: 'Tetap di sini',
}

/** Back to the product list, asking first when the address form has been filled in. */
function useLeaveCheckout(state: CheckoutState) {
  const router = useRouter()
  const { confirm, dialog } = useConfirm()
  const leave = async () => {
    if (isFormEmpty(state.form) || (await confirm(LEAVE))) router.push('/products')
  }
  return { leave, dialog }
}

function EmptyCart() {
  return (
    <div className="flex flex-col items-center px-6 pt-16 pb-24 text-center">
      <span className="relative flex size-24 items-center justify-center rounded-full bg-[var(--sf-fg)]/30">
        <span
          className="absolute -top-1 -right-2 size-6 rounded-full border-4 border-[var(--sf-fg)]/60"
          aria-hidden
        />
        <ShoppingBag className="size-10 text-[var(--sf-primary)]" aria-hidden />
      </span>
      <p className="mt-5 text-base font-semibold text-neutral-800">Keranjang masih kosong</p>
      <p className="mt-1 text-sm text-neutral-600">Yuk, pilih produk reusable untuk rumahmu.</p>
      <Link
        href="/products"
        className="mt-4 inline-flex h-11 items-center rounded-xl bg-[var(--sf-primary)] px-5 text-sm font-semibold text-[var(--sf-fg)]"
      >
        Pilih produk
      </Link>
      <TabBar />
    </div>
  )
}

function BackButton({ state }: { state: CheckoutState }) {
  const { leave, dialog } = useLeaveCheckout(state)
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
  return (
    <>
      <button type="button" onClick={leave} aria-label="Kembali ke produk" className={BACK}>
        <ArrowLeft className="size-5" aria-hidden />
      </button>
      {dialog}
    </>
  )
}

function CheckoutBar({ state, total }: { state: CheckoutState; total: number }) {
  return (
    <div className={`${BOTTOM_BAR} bottom-0`}>
      <div className="flex items-center gap-3">
        <BackButton state={state} />
        <div className="min-w-0">
          <span className="block text-[11px] text-neutral-600">Total</span>
          <span className="block text-base font-bold text-[var(--sf-primary)] tabular-nums">
            {formatRupiah(total)}
          </span>
        </div>
        {state.step === 'address' ? (
          <button type="submit" form="address-form" className={`${CTA} flex-1`}>
            Lanjut
          </button>
        ) : (
          <button
            type="button"
            onClick={state.pay}
            disabled={state.submitting || !state.shipping.selected}
            className={`${CTA} flex-1`}
          >
            {state.submitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Bayar sekarang
          </button>
        )}
      </div>
    </div>
  )
}

export function Checkout({ storeName }: { storeName: string }) {
  const state = useCheckout()
  const { leave, dialog } = useLeaveCheckout(state)
  const { setForm } = state
  const fillProfile = useCallback(
    (buyer: Buyer) =>
      setForm((form) => ({
        ...form,
        name: form.name || buyer.name,
        email: buyer.email,
      })),
    [setForm]
  )
  const { me, signOut } = useBuyer(fillProfile)
  const selected = state.shipping.selected
  const shipping = selected ? selected.price - selected.discount : 0
  return (
    <>
      <StoreHeader
        storeName={storeName}
        title="Pembayaran"
        onLeave={(event) => {
          if (isFormEmpty(state.form)) return
          event.preventDefault()
          void leave()
        }}
      />
      {dialog}
      {state.lines.length === 0 && !state.submitting ? (
        <EmptyCart />
      ) : me?.customer ? (
        <CheckoutBody state={state} shipping={shipping}>
          <SignedIn buyer={me.customer} onSignOut={signOut} />
        </CheckoutBody>
      ) : (
        <SignInGate me={me} />
      )}
    </>
  )
}

function CheckoutBody({
  state,
  shipping,
  children,
}: {
  state: CheckoutState
  shipping: number
  children: React.ReactNode
}) {
  return (
    <div className="space-y-4 p-4 pb-28">
      {children}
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
          shipping={state.shipping}
          error={state.error}
          onEditAddress={() => state.setStep('address')}
        />
      )}
      <CheckoutBar state={state} total={state.subtotal + shipping} />
    </div>
  )
}
