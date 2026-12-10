'use client'

import { X } from 'lucide-react'
import { useEffect, useState } from 'react'

const PATH =
  'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z'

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
        <svg viewBox="0 0 24 24" className="size-7" fill="currentColor" aria-hidden>
          <path d={PATH} />
        </svg>
      </a>
    </div>
  )
}
