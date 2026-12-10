'use client'

import { MapPin } from 'lucide-react'
import { FIELDS, type FieldError, type Form } from './checkout-fields'
import { Card } from './checkout-ui'

// text-base (16px): smaller inputs make iOS Safari zoom the page on focus.
const INPUT =
  'h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base focus:border-[var(--sf-primary)] focus:outline-none'

type Field = (typeof FIELDS)[number]

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: Field
  value: string
  onChange: (value: string) => void
}) {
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
        onChange={(event) => onChange(event.target.value)}
        className={`${INPUT} mt-1 h-auto py-2`}
      />
    )
  }
  return (
    <input
      {...shared}
      type={field.type}
      inputMode={'inputMode' in field ? field.inputMode : undefined}
      onChange={(event) => onChange(event.target.value)}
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
  onChange: (form: Form) => void
  onSubmit: () => void
}) {
  return (
    <form
      id="address-form"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <Card
        icon={<MapPin className="size-4 text-[var(--sf-primary)]" aria-hidden />}
        title="Alamat pengiriman"
      >
        <div className="space-y-3">
          {FIELDS.map((field) => {
            const message = fieldErrors.find((item) => item.field === field.name)?.message
            return (
              <div key={field.name}>
                <label htmlFor={field.name} className="block text-xs font-medium text-neutral-700">
                  {field.label}
                </label>
                <FieldInput
                  field={field}
                  value={form[field.name]}
                  onChange={(value) => onChange({ ...form, [field.name]: value })}
                />
                {message && <p className="mt-1 text-xs text-red-700">{message}</p>}
              </div>
            )
          })}
        </div>
      </Card>
    </form>
  )
}
