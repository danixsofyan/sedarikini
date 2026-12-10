'use client'

import { useSyncExternalStore } from 'react'

export type CartLine = {
  variantId: string
  sku: string
  productSlug: string
  productName: string
  variantName: string
  price: number
  qty: number
}

const KEY = 'sdk_cart'
const EVENT = 'sdk-cart-change'
const EMPTY: CartLine[] = []
let cached: { raw: string | null; lines: CartLine[] } = { raw: null, lines: EMPTY }

function read(): CartLine[] {
  const raw = window.localStorage.getItem(KEY)
  if (raw === cached.raw) return cached.lines
  let lines: CartLine[] = EMPTY
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (Array.isArray(parsed)) lines = parsed as CartLine[]
  } catch {
    lines = EMPTY
  }
  cached = { raw, lines }
  return lines
}

function write(lines: CartLine[]) {
  window.localStorage.setItem(KEY, JSON.stringify(lines))
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}

export function useCart() {
  return useSyncExternalStore(subscribe, read, () => EMPTY)
}

export const cart = {
  add(line: CartLine) {
    const lines = read()
    const existing = lines.find((item) => item.variantId === line.variantId)
    write(
      existing
        ? lines.map((item) =>
            item.variantId === line.variantId
              ? { ...item, qty: Math.min(99, item.qty + line.qty) }
              : item
          )
        : [...lines, line]
    )
  },
  setQty(variantId: string, qty: number) {
    write(
      read()
        .map((item) =>
          item.variantId === variantId ? { ...item, qty: Math.max(0, Math.min(99, qty)) } : item
        )
        .filter((item) => item.qty > 0)
    )
  },
  clear() {
    write([])
  },
}

export const cartTotal = (lines: CartLine[]) =>
  lines.reduce((sum, line) => sum + line.price * line.qty, 0)

export const cartCount = (lines: CartLine[]) => lines.reduce((sum, line) => sum + line.qty, 0)
