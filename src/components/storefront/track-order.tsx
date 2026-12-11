'use client'

import { PackageSearch } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

const ORDER_CODE = /^SDK-[A-Z0-9]{10}$/

/** Opens an order's status page from its code, without signing in. */
export function TrackOrder() {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [invalid, setInvalid] = useState(false)
  return (
    <form
      className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5"
      onSubmit={(event) => {
        event.preventDefault()
        const value = code.trim().toUpperCase()
        if (!ORDER_CODE.test(value)) return setInvalid(true)
        router.push(`/orders/${value}`)
      }}
    >
      <label htmlFor="order-code" className="flex items-center gap-3 text-sm font-semibold">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-700">
          <PackageSearch className="size-4" aria-hidden />
        </span>
        Lacak dengan kode pesanan
      </label>
      <div className="mt-3 flex gap-2">
        <input
          id="order-code"
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            setInvalid(false)
          }}
          placeholder="SDK-XXXXXXXXXX"
          autoComplete="off"
          className="h-11 min-w-0 flex-1 rounded-lg border border-neutral-300 px-3 font-mono text-sm uppercase"
        />
        <button
          type="submit"
          className="h-11 shrink-0 rounded-lg bg-[var(--sf-primary)] px-4 text-sm font-semibold text-[var(--sf-fg)]"
        >
          Lacak
        </button>
      </div>
      {invalid && (
        <p className="mt-2 text-xs text-red-700">
          Kode pesanan diawali SDK- lalu sepuluh huruf atau angka.
        </p>
      )}
    </form>
  )
}
