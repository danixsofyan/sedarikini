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

const optionalNumber = (value: string) => (value ? Number(value) : null)

function NumberField({
  label,
  min,
  value,
  onChange,
}: {
  label: string
  min: number
  value: number | string
  onChange: (value: string) => void
}) {
  return (
    <label className="text-xs">
      {label}
      <input
        type="number"
        min={min}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input"
      />
    </label>
  )
}

function VariantNumbers({
  row,
  onChange,
}: {
  row: VariantRow
  onChange: (patch: Partial<VariantRow>) => void
}) {
  const t = useTranslations('products.variants')
  return (
    <>
      <NumberField
        label={t('price')}
        min={0}
        value={row.price}
        onChange={(value) => onChange({ price: Number(value) })}
      />
      <NumberField
        label={t('compareAtPrice')}
        min={0}
        value={row.compareAtPrice ?? ''}
        onChange={(value) => onChange({ compareAtPrice: optionalNumber(value) })}
      />
      <NumberField
        label={t('unitCost')}
        min={0}
        value={row.unitCost ?? ''}
        onChange={(value) => onChange({ unitCost: optionalNumber(value) })}
      />
      <NumberField
        label={t('weight')}
        min={1}
        value={row.weightGrams}
        onChange={(value) => onChange({ weightGrams: Number(value) })}
      />
    </>
  )
}

function VariantStatus({
  isActive,
  onChange,
  onRemove,
}: {
  isActive: boolean
  onChange: (patch: Partial<VariantRow>) => void
  onRemove?: (() => void) | undefined
}) {
  const t = useTranslations('products.variants')
  const tc = useTranslations('common')
  return (
    <div className="flex items-center gap-4 text-xs sm:col-span-7">
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => onChange({ isActive: e.target.checked })}
        />
        {tc('active')}
      </label>
      {onRemove && (
        <button type="button" onClick={onRemove} className="text-destructive underline">
          {t('remove')}
        </button>
      )}
    </div>
  )
}

function VariantFields({
  row,
  onChange,
  onRemove,
}: {
  row: VariantRow
  onChange: (patch: Partial<VariantRow>) => void
  onRemove?: (() => void) | undefined
}) {
  const t = useTranslations('products.variants')
  return (
    <div className="grid gap-2 rounded-xl bg-muted/50 p-3 sm:grid-cols-7">
      <label className="text-xs sm:col-span-2">
        {t('name')}
        <input
          value={row.name}
          onChange={(e) => onChange({ name: e.target.value })}
          className="input"
          required
        />
      </label>
      <label className="text-xs">
        {t('sku')}
        <input
          value={row.sku}
          onChange={(e) => onChange({ sku: e.target.value })}
          className="input"
          required
        />
      </label>
      <VariantNumbers row={row} onChange={onChange} />
      <VariantStatus isActive={row.isActive} onChange={onChange} onRemove={onRemove} />
    </div>
  )
}

export function VariantsEditor({ initial }: { initial: VariantRow[] }) {
  const t = useTranslations('products.variants')
  const [rows, setRows] = useState<VariantRow[]>(initial.length > 0 ? initial : [EMPTY])
  const update = (index: number, patch: Partial<VariantRow>) =>
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  const remove = (index: number) => setRows((current) => current.filter((_, i) => i !== index))

  return (
    <fieldset className="space-y-3">
      <legend className="label">{t('legend')}</legend>
      <input type="hidden" name="variants" value={JSON.stringify(rows)} />
      {rows.map((row, index) => (
        <VariantFields
          key={row.id ?? `new-${index}`}
          row={row}
          onChange={(patch) => update(index, patch)}
          onRemove={rows.length > 1 ? () => remove(index) : undefined}
        />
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
