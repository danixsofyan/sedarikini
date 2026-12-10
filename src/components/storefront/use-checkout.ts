'use client'

import { useEffect, useRef, useState } from 'react'
import { cart, cartCount, cartTotal, useCart, type CartLine } from '@/components/site/cart-store'
import { trackEvent } from '@/components/site/pixels'
import { EMPTY_FORM, FIELDS, isFormEmpty, type FieldError, type Form } from './checkout-fields'

export type Step = 'address' | 'summary'

export type ShippingOption = {
  service: string
  name: string
  etd: string | null
  price: number
  discount: number
}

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

const itemsOf = (lines: CartLine[]) =>
  lines.map((line) => ({ variantId: line.variantId, qty: line.qty }))

type Fetched = { key: string; options: ShippingOption[]; error: string | null }

/** JNE options for the chosen village, fetched when the buyer reaches the summary. */
function useShippingRates(active: boolean, areaId: string, lines: CartLine[]) {
  const [fetched, setFetched] = useState<Fetched>({ key: '', options: [], error: null })
  const [service, setService] = useState<string | null>(null)
  const key =
    active && areaId ? JSON.stringify({ areaId: Number(areaId), items: itemsOf(lines) }) : ''
  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    fetch('/api/v1/shipping/rates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: key,
      signal: controller.signal,
    })
      .then((response) => response.json())
      .then((json: { data?: ShippingOption[]; error?: { message: string } }) =>
        setFetched({ key, options: json.data ?? [], error: json.error?.message ?? null })
      )
      .catch(() => {
        if (!controller.signal.aborted)
          setFetched({ key, options: [], error: 'Ongkir belum bisa dicek. Coba lagi.' })
      })
    return () => controller.abort()
  }, [key])
  const current = fetched.key === key ? fetched : { options: [], error: null }
  const selected =
    current.options.find((option) => option.service === service) ?? current.options[0] ?? null
  return { ...current, loading: Boolean(key) && fetched.key !== key, selected, setService }
}

async function postCheckout(
  form: Form,
  lines: CartLine[],
  idempotencyKey: string,
  service: string
) {
  const fields = Object.fromEntries(FIELDS.map((field) => [field.name, form[field.name]]))
  const response = await fetch('/api/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...fields,
      service,
      idempotencyKey,
      items: itemsOf(lines),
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
  const shipping = useShippingRates(step === 'summary', form.areaId, lines)

  async function pay() {
    const service = shipping.selected?.service
    if (!service) return
    setSubmitting(true)
    setError(null)
    setFieldErrors([])
    idempotencyKey.current ??= crypto.randomUUID()
    try {
      const { ok, json } = await postCheckout(form, lines, idempotencyKey.current, service)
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

  return {
    lines,
    step,
    setStep,
    form,
    setForm,
    submitting,
    error,
    fieldErrors,
    subtotal,
    shipping,
    pay,
  }
}
