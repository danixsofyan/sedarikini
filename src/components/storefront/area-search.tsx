'use client'

import { Loader2, MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AREA_PARTS, type AreaPart } from './checkout-fields'

export type Area = { id: number; label: string } & Record<AreaPart, string>

export const INPUT =
  'h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base focus:border-[var(--sf-primary)] focus:outline-none'

function useAreaSearch(query: string) {
  const [found, setFound] = useState<{ q: string; items: Area[] }>({ q: '', items: [] })
  const q = query.trim()
  useEffect(() => {
    if (q.length < 3) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/v1/shipping/areas?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
          cache: 'no-cache',
        })
        const json = (await response.json()) as { data?: Area[] }
        setFound({ q, items: json.data ?? [] })
      } catch {
        if (!controller.signal.aborted) setFound({ q, items: [] })
      }
    }, 300)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [q])
  const done = found.q === q
  return { results: done ? found.items : [], loading: q.length >= 3 && !done }
}

function SelectedArea({
  parts,
  onChange,
}: {
  parts: Record<AreaPart, string>
  onChange: () => void
}) {
  return (
    <div className="mt-1 rounded-lg border border-neutral-300 bg-neutral-50 p-3 text-sm">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
        {AREA_PARTS.map(([key, label]) => (
          <div key={key}>
            <dt className="text-xs text-neutral-500">{label}</dt>
            <dd className="font-medium text-neutral-800">{parts[key]}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        onClick={onChange}
        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--sf-primary)] underline"
      >
        <MapPin className="size-3.5" aria-hidden />
        Ganti daerah tujuan
      </button>
    </div>
  )
}

function AreaList({
  id,
  areas,
  onSelect,
}: {
  id: string
  areas: Area[]
  onSelect: (area: Area) => void
}) {
  return (
    <ul
      id={id}
      role="listbox"
      className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-lg border border-neutral-200 bg-white p-1 shadow-lg"
    >
      {areas.map((area) => (
        <li key={area.id} role="option" aria-selected={false}>
          <button
            type="button"
            onClick={() => onSelect(area)}
            className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-neutral-100"
          >
            {area.label}
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Village search: the buyer types a village or district and picks one; JNE codes come with it. */
export function AreaSearch({
  id,
  selected,
  placeholder,
  onSelect,
}: {
  id: string
  selected: Record<AreaPart, string> | null
  placeholder: string
  onSelect: (area: Area | null) => void
}) {
  const [query, setQuery] = useState('')
  const { results, loading } = useAreaSearch(query)

  if (selected) return <SelectedArea parts={selected} onChange={() => onSelect(null)} />
  return (
    <div className="relative mt-1">
      <input
        id={id}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={results.length > 0}
        aria-controls={`${id}-list`}
        className={INPUT}
      />
      {loading && (
        <Loader2
          className="absolute top-3.5 right-3 size-4 animate-spin text-neutral-400"
          aria-hidden
        />
      )}
      {results.length > 0 && <AreaList id={`${id}-list`} areas={results} onSelect={onSelect} />}
      {!loading && query.trim().length >= 3 && results.length === 0 && (
        <p className="mt-1 text-xs text-neutral-500">
          Tidak ditemukan. Coba nama kecamatan, kota, atau kode pos.
        </p>
      )}
    </div>
  )
}
