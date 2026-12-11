'use client'

import {
  ChevronRight,
  Leaf,
  Loader2,
  PackageSearch,
  ReceiptText,
  ShieldCheck,
  UserRoundCheck,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { TabBar } from './tab-bar'

export type Buyer = { name: string; email: string }
type Me = { customer: Buyer | null; googleEnabled: boolean }

const GOOGLE_PATHS = [
  [
    '#EA4335',
    'M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z',
  ],
  [
    '#4285F4',
    'M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z',
  ],
  [
    '#FBBC05',
    'M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z',
  ],
  [
    '#34A853',
    'M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z',
  ],
] as const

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

export function GoogleButton({ next, className = '' }: { next: string; className?: string }) {
  return (
    <a
      href={`/api/v1/auth/google/start?next=${next}`}
      className={`flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-neutral-800 shadow-sm transition hover:bg-neutral-50 motion-safe:active:scale-[0.98] ${className}`}
    >
      <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
        {GOOGLE_PATHS.map(([fill, d]) => (
          <path key={fill} fill={fill} d={d} />
        ))}
      </svg>
      Masuk dengan Google
    </a>
  )
}

const BENEFITS = [
  { Icon: UserRoundCheck, text: 'Nama dan email terisi otomatis' },
  { Icon: ReceiptText, text: 'Semua pesanan tersimpan di Pesanan saya' },
  { Icon: ShieldCheck, text: 'Tanpa kata sandi baru, cukup akun Google' },
] as const

function GateHero() {
  return (
    <div className="relative overflow-hidden rounded-b-[2rem] bg-[var(--sf-primary)] px-6 pt-10 pb-14 text-center text-white">
      <span
        className="absolute -top-10 -left-10 size-36 rounded-full bg-[var(--sf-fg)]/15"
        aria-hidden
      />
      <span
        className="absolute top-6 -right-8 size-24 rounded-full border-[10px] border-[var(--sf-fg)]/25"
        aria-hidden
      />
      <span className="absolute -bottom-12 left-1/3 size-28 rounded-full bg-white/5" aria-hidden />
      <Leaf
        className="absolute right-10 bottom-6 size-6 rotate-12 text-[var(--sf-fg)]/60"
        aria-hidden
      />
      <Leaf
        className="absolute top-10 left-8 size-4 -rotate-45 text-[var(--sf-fg)]/50"
        aria-hidden
      />
      <Image
        src="/icon.png"
        alt=""
        width={64}
        height={64}
        className="relative mx-auto size-16 rounded-2xl shadow-lg ring-2 ring-[var(--sf-fg)]/40"
      />
      <h2 className="relative mt-4 text-xl font-bold">Masuk dulu untuk memesan</h2>
      <p className="relative mt-1 text-sm text-white/75">
        Sekali masuk, belanja berikutnya lebih cepat.
      </p>
    </div>
  )
}

function TrackLink() {
  return (
    <Link
      href="/orders"
      className="flex items-center gap-3 rounded-2xl bg-white p-4 text-sm shadow-sm ring-1 ring-black/5"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-700">
        <PackageSearch className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-neutral-800">Mau melacak pesanan?</span>
        <span className="block text-xs text-neutral-500">Lacak dengan kode pesanan</span>
      </span>
      <ChevronRight className="size-4 text-neutral-400" aria-hidden />
    </Link>
  )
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
    <div className="pb-24">
      <GateHero />
      <div className="relative -mt-8 space-y-4 px-4">
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          {me.googleEnabled ? (
            <GoogleButton next="/checkout" />
          ) : (
            <p className="text-center text-sm text-red-700">
              Masuk dengan Google sedang tidak tersedia.
            </p>
          )}
          {loginFailed() && (
            <p className="mt-3 text-center text-sm text-red-700">
              Masuk dengan Google gagal. Coba lagi.
            </p>
          )}
          <ul className="mt-5 space-y-3">
            {BENEFITS.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-neutral-700">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--sf-fg)]/30 text-[var(--sf-primary)]">
                  <Icon className="size-4" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <TrackLink />
      </div>
      <TabBar />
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
