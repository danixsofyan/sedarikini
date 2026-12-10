'use client'

import { MapPin } from 'lucide-react'
import { useState } from 'react'
// INPUT is text-base (16px): smaller inputs make iOS Safari zoom the page on focus.
import { type Area, AreaSearch, INPUT } from './area-search'
import { AREA_PARTS, FIELDS, type FieldError, type Form } from './checkout-fields'
import { Card } from './checkout-ui'
import { GoogleSignIn } from './google-sign-in'

const AREA_REQUIRED = 'Pilih daerah tujuan dari daftar.'

type Field = (typeof FIELDS)[number]

const withArea = (form: Form, area: Area | null): Form => ({
  ...form,
  areaId: area ? String(area.id) : '',
  areaLabel: area?.label ?? '',
  ...Object.fromEntries(AREA_PARTS.map(([key]) => [key, area?.[key] ?? ''])),
})

function FieldInput({
  field,
  form,
  onChange,
}: {
  field: Field
  form: Form
  onChange: (form: Form) => void
}) {
  if (field.type === 'area') {
    return (
      <AreaSearch
        id={field.name}
        selected={form.areaId ? form : null}
        placeholder={field.placeholder}
        onSelect={(area) => onChange(withArea(form, area))}
      />
    )
  }
  const value = form[field.name]
  const set = (next: string) => onChange({ ...form, [field.name]: next })
  const shared = {
    id: field.name,
    value,
    autoComplete: field.autoComplete,
    required: 'required' in field,
    placeholder: 'placeholder' in field ? field.placeholder : undefined,
  }
  if (field.type === 'textarea') {
    return (
      <textarea
        {...shared}
        rows={3}
        onChange={(event) => set(event.target.value)}
        className={`${INPUT} mt-1 h-auto py-2`}
      />
    )
  }
  return (
    <input
      {...shared}
      type={field.type}
      onChange={(event) => set(event.target.value)}
      className={`${INPUT} mt-1`}
    />
  )
}

export function AddressForm({
  form,
  fieldErrors,
  onChange,
  onSubmit,
}: {
  form: Form
  fieldErrors: FieldError[]
  onChange: React.Dispatch<React.SetStateAction<Form>>
  onSubmit: () => void
}) {
  const [areaMissing, setAreaMissing] = useState(false)
  const errors =
    areaMissing && !form.areaId
      ? [...fieldErrors, { field: 'areaId', message: AREA_REQUIRED }]
      : fieldErrors
  return (
    <form
      id="address-form"
      onSubmit={(event) => {
        event.preventDefault()
        if (!form.areaId) return setAreaMissing(true)
        onSubmit()
      }}
    >
      <Card
        icon={<MapPin className="size-4 text-[var(--sf-primary)]" aria-hidden />}
        title="Alamat pengiriman"
      >
        <GoogleSignIn onProfile={onChange} />
        <div className="space-y-3">
          {FIELDS.map((field) => {
            const message = errors.find((item) => item.field === field.name)?.message
            return (
              <div key={field.name}>
                <label htmlFor={field.name} className="block text-xs font-medium text-neutral-700">
                  {field.label}
                </label>
                <FieldInput field={field} form={form} onChange={onChange} />
                {message && <p className="mt-1 text-xs text-red-700">{message}</p>}
              </div>
            )
          })}
        </div>
      </Card>
    </form>
  )
}
