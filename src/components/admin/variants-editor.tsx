'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

export type VariantRow = {
  id: string | null
  sku: string
  name: string
  price: number
  compareAtPrice: number | null
  unitCost: number | null
  weightGrams: number
  isActive: boolean
}

const EMPTY: VariantRow = {
  id: null,
  sku: '',
  name: '',
  price: 0,
  compareAtPrice: null,
  unitCost: null,
  weightGrams: 50,
  isActive: true,
}

export function VariantsEditor({ initial }: { initial: VariantRow[] }) {
  const t = useTranslations('products.variants')
  const tc = useTranslations('common')
  const [rows, setRows] = useState<VariantRow[]>(initial.length > 0 ? initial : [EMPTY])
  const update = (index: number, patch: Partial<VariantRow>) =>
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)))

  return (
    <fieldset className="space-y-3">
      <legend className="label">{t('legend')}</legend>
      <input type="hidden" name="variants" value={JSON.stringify(rows)} />
      {rows.map((row, index) => (
        <div
          key={row.id ?? `new-${index}`}
          className="grid gap-2 rounded-xl bg-muted/50 p-3 sm:grid-cols-7"
        >
          <label className="text-xs sm:col-span-2">
            {t('name')}
            <input
              value={row.name}
              onChange={(e) => update(index, { name: e.target.value })}
              className="input"
              required
            />
          </label>
          <label className="text-xs">
            {t('sku')}
            <input
              value={row.sku}
              onChange={(e) => update(index, { sku: e.target.value })}
              className="input"
              required
            />
          </label>
          <label className="text-xs">
            {t('price')}
            <input
              type="number"
              min={0}
              value={row.price}
              onChange={(e) => update(index, { price: Number(e.target.value) })}
              className="input"
            />
          </label>
          <label className="text-xs">
            {t('compareAtPrice')}
            <input
              type="number"
              min={0}
              value={row.compareAtPrice ?? ''}
              onChange={(e) =>
                update(index, { compareAtPrice: e.target.value ? Number(e.target.value) : null })
              }
              className="input"
            />
          </label>
          <label className="text-xs">
            {t('unitCost')}
            <input
              type="number"
              min={0}
              value={row.unitCost ?? ''}
              onChange={(e) =>
                update(index, { unitCost: e.target.value ? Number(e.target.value) : null })
              }
              className="input"
            />
          </label>
          <label className="text-xs">
            {t('weight')}
            <input
              type="number"
              min={1}
              value={row.weightGrams}
              onChange={(e) => update(index, { weightGrams: Number(e.target.value) })}
              className="input"
            />
          </label>
          <div className="flex items-center gap-4 text-xs sm:col-span-7">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={row.isActive}
                onChange={(e) => update(index, { isActive: e.target.checked })}
              />
              {tc('active')}
            </label>
            {rows.length > 1 && (
              <button
                type="button"
                onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
                className="text-destructive underline"
              >
                {t('remove')}
              </button>
            )}
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => setRows((current) => [...current, EMPTY])}
        className="rounded-md border bg-background px-3 py-1 text-sm shadow-xs"
      >
        {t('add')}
      </button>
    </fieldset>
  )
}
