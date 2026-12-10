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
    name: 'areaId',
    label: 'Kecamatan atau desa',
    type: 'area',
    autoComplete: 'off',
    required: true,
    placeholder: 'Ketik nama desa atau kecamatan, misalnya Ngamprah',
  },
  {
    name: 'address',
    label: 'Alamat lengkap',
    type: 'textarea',
    autoComplete: 'street-address',
    required: true,
    placeholder: 'Nama jalan, nomor rumah, RT/RW, patokan',
  },
  {
    name: 'note',
    label: 'Catatan untuk penjual (opsional)',
    type: 'textarea',
    autoComplete: 'off',
  },
] as const

export type FieldName = (typeof FIELDS)[number]['name']
/** `areaLabel` holds the chosen village's full name for display; `areaId` is what is sent. */
export type Form = Record<FieldName | 'areaLabel', string>
export const EMPTY_FORM = {
  ...Object.fromEntries(FIELDS.map((field) => [field.name, ''])),
  areaLabel: '',
} as Form

export const isFormEmpty = (form: Form) => Object.values(form).every((value) => value.trim() === '')
