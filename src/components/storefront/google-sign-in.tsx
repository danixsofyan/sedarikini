'use client'

import { Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'

export type Buyer = { name: string; email: string }
type Me = { customer: Buyer | null; googleEnabled: boolean }

const GOOGLE_PATH =
  'M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.68 3.7 14.55 2.75 12 2.75 6.89 2.75 2.75 6.89 2.75 12s4.14 9.25 9.25 9.25c5.34 0 8.88-3.75 8.88-9.04 0-.61-.07-1.07-.15-1.53z'

const CENTERED = 'flex min-h-[calc(100svh-3.5rem)] flex-col items-center justify-center p-6'

const loginFailed = () =>
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('login')

/** The signed-in buyer; `me` stays null until `/api/v1/me` answers. */
export function useBuyer(onSignedIn: (buyer: Buyer) => void) {
  const [me, setMe] = useState<Me | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/v1/me')
      .then((response) => (response.ok ? (response.json() as Promise<{ data: Me }>) : null))
      .then((json) => {
        if (!active) return
        const data = json?.data ?? { customer: null, googleEnabled: false }
        setMe(data)
        if (data.customer) onSignedIn(data.customer)
      })
      .catch(() => {
        if (active) setMe({ customer: null, googleEnabled: false })
      })
    return () => {
      active = false
    }
  }, [onSignedIn])

  const signOut = useCallback(async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST' })
    setMe((current) => current && { ...current, customer: null })
  }, [])

  return { me, signOut }
}

/** Checkout needs a Google sign-in; the cart stays in the browser across the round trip. */
export function SignInGate({ me }: { me: Me | null }) {
  if (!me)
    return (
      <div className={CENTERED}>
        <p className="flex items-center gap-2 text-sm text-neutral-600">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Memeriksa akun…
        </p>
      </div>
    )
  return (
    <div className={`${CENTERED} gap-4 text-center`}>
      <h2 className="text-lg font-bold">Masuk dulu untuk memesan</h2>
      <p className="text-sm text-neutral-600">
        Dengan akun Google, nama dan emailmu terisi otomatis dan semua pesananmu tersimpan di
        halaman Pesanan saya.
      </p>
      {me.googleEnabled ? (
        <a
          href="/api/v1/auth/google/start?next=/checkout"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-neutral-800 hover:bg-neutral-50"
        >
          <svg viewBox="0 0 24 24" className="size-5 fill-[#4285f4]" aria-hidden>
            <path d={GOOGLE_PATH} />
          </svg>
          Masuk dengan Google
        </a>
      ) : (
        <p className="text-sm text-red-700">Masuk dengan Google sedang tidak tersedia.</p>
      )}
      {loginFailed() && (
        <p className="text-sm text-red-700">Masuk dengan Google gagal. Coba lagi.</p>
      )}
      <p className="text-xs text-neutral-500">
        Mau melacak pesanan?{' '}
        <Link href="/orders" className="font-semibold underline">
          Lacak dengan kode pesanan
        </Link>
      </p>
    </div>
  )
}

export function SignedIn({ buyer, onSignOut }: { buyer: Buyer; onSignOut: () => void }) {
  return (
    <p className="flex items-center justify-between gap-3 rounded-lg bg-neutral-50 px-3 py-2 text-xs text-neutral-700">
      <span className="min-w-0 truncate">
        Masuk sebagai <strong>{buyer.name}</strong> ({buyer.email})
      </span>
      <span className="flex shrink-0 gap-3">
        <Link href="/orders" className="font-semibold underline">
          Pesanan saya
        </Link>
        <button type="button" onClick={onSignOut} className="font-semibold underline">
          Keluar
        </button>
      </span>
    </p>
  )
}
