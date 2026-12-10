'use client'

import { useEffect, useRef, useState } from 'react'
import { cart, cartCount, cartTotal, useCart, type CartLine } from '@/components/site/cart-store'
import { trackEvent } from '@/components/site/pixels'
import { EMPTY_FORM, FIELDS, isFormEmpty, type FieldError, type Form } from './checkout-fields'

export type Step = 'address' | 'summary'

type CheckoutResponse = {
  data?: { code: string; redirectUrl: string | null }
  error?: { message: string; details?: FieldError[] }
}

function useTrackInitiate(lines: CartLine[], subtotal: number) {
  const tracked = useRef(false)
  useEffect(() => {
    if (tracked.current || lines.length === 0) return
    tracked.current = true
    trackEvent('InitiateCheckout', {
      content_ids: lines.map((line) => line.sku),
      num_items: cartCount(lines),
      value: subtotal,
      currency: 'IDR',
    })
  }, [lines, subtotal])
}

function useLeaveGuard(active: boolean) {
  useEffect(() => {
    if (!active) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [active])
}

async function postCheckout(form: Form, lines: CartLine[], idempotencyKey: string) {
  const response = await fetch('/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...form,
      idempotencyKey,
      items: lines.map((line) => ({ variantId: line.variantId, qty: line.qty })),
    }),
  })
  const json = (await response.json()) as CheckoutResponse
  return { ok: response.ok && Boolean(json.data), json }
}

export function useCheckout() {
  const lines = useCart()
  const [step, setStep] = useState<Step>('address')
  const [form, setForm] = useState<Form>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([])
  const idempotencyKey = useRef<string | null>(null)
  const subtotal = cartTotal(lines)
  useTrackInitiate(lines, subtotal)
  useLeaveGuard(!isFormEmpty(form) && !submitting)

  async function pay() {
    setSubmitting(true)
    setError(null)
    setFieldErrors([])
    idempotencyKey.current ??= crypto.randomUUID()
    try {
      const { ok, json } = await postCheckout(form, lines, idempotencyKey.current)
      if (!ok || !json.data) {
        const details = json.error?.details ?? []
        setFieldErrors(details)
        if (details.some((item) => FIELDS.some((field) => field.name === item.field)))
          setStep('address')
        throw new Error(json.error?.message ?? 'Pesanan gagal dibuat.')
      }
      cart.clear()
      window.location.assign(json.data.redirectUrl ?? `/orders/${json.data.code}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pesanan gagal dibuat.')
      setSubmitting(false)
    }
  }

  return { lines, step, setStep, form, setForm, submitting, error, fieldErrors, subtotal, pay }
}
