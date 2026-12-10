export type FieldError = { field: string; message: string }

export const FIELDS = [
  { name: 'name', label: 'Nama penerima', type: 'text', autoComplete: 'name', required: true },
  {
    name: 'phone',
    label: 'Nomor WhatsApp',
    type: 'tel',
    autoComplete: 'tel',
    required: true,
    placeholder: '081234567890',
  },
  { name: 'email', label: 'Email (opsional)', type: 'email', autoComplete: 'email' },
  {
    name: 'address',
    label: 'Alamat lengkap',
    type: 'textarea',
    autoComplete: 'street-address',
    required: true,
    placeholder: 'Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan',
  },
  {
    name: 'city',
    label: 'Kota/Kabupaten',
    type: 'text',
    autoComplete: 'address-level2',
    required: true,
  },
  {
    name: 'postalCode',
    label: 'Kode pos',
    type: 'text',
    autoComplete: 'postal-code',
    required: true,
    inputMode: 'numeric',
  },
  {
    name: 'note',
    label: 'Catatan untuk penjual (opsional)',
    type: 'textarea',
    autoComplete: 'off',
  },
] as const

export type FieldName = (typeof FIELDS)[number]['name']
export type Form = Record<FieldName, string>
export const EMPTY_FORM = Object.fromEntries(FIELDS.map((field) => [field.name, ''])) as Form

export const isFormEmpty = (form: Form) => Object.values(form).every((value) => value.trim() === '')
