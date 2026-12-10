'use client'

import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { BrandIcon, WHATSAPP_PATH } from './social-links'

const DISMISSED_KEY = 'wa-tip-dismissed'
const TIP_DELAY_MS = 3000

function dismiss(setOpen: (open: boolean) => void) {
  sessionStorage.setItem(DISMISSED_KEY, '1')
  setOpen(false)
}

function useTip() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (sessionStorage.getItem(DISMISSED_KEY)) return
    const timer = setTimeout(() => setOpen(true), TIP_DELAY_MS)
    return () => clearTimeout(timer)
  }, [])
  const close = () => dismiss(setOpen)
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismiss(setOpen)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
  return { open, close }
}

function HelpTip({ href, onClose }: { href: string; onClose: () => void }) {
  return (
    <div className="absolute right-0 bottom-[4.25rem] w-64 rounded-2xl border border-neutral-100 bg-white p-4 text-ink shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup pesan bantuan"
        className="absolute -top-2.5 -right-2.5 flex size-7 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-400 shadow-md hover:text-neutral-700"
      >
        <X className="size-3.5" aria-hidden />
      </button>
      <a href={href} target="_blank" rel="noopener" className="block">
        <p className="flex items-center gap-2 text-xs font-bold tracking-wider text-brand uppercase">
          <span className="size-2 rounded-full bg-lime ring-2 ring-brand" aria-hidden />
          Butuh bantuan?
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
          Halo! Ada yang bisa kami bantu? Hubungi admin kami lewat WhatsApp di sini.
        </p>
      </a>
      <span
        className="absolute right-5 -bottom-1.5 size-3 rotate-45 border-r border-b border-neutral-100 bg-white"
        aria-hidden
      />
    </div>
  )
}

export function WhatsAppButton({ number }: { number: string }) {
  const tip = useTip()
  const href = `https://wa.me/${number}?text=${encodeURIComponent('Halo Sedarikini, saya mau tanya produk.')}`
  return (
    <div className="fixed right-4 bottom-4 z-50">
      {tip.open && <HelpTip href={href} onClose={tip.close} />}
      <a
        href={href}
        target="_blank"
        rel="noopener"
        aria-label="Hubungi Sedarikini lewat WhatsApp"
        className="flex size-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-lg transition motion-safe:hover:scale-105"
      >
        <BrandIcon path={WHATSAPP_PATH} className="size-7" />
      </a>
    </div>
  )
}
