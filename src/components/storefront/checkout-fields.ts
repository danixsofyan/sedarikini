export type FieldError = { field: string; message: string }

export const FIELDS = [
  {
    name: 'areaId',
    label: 'Daerah tujuan',
    type: 'area',
    autoComplete: 'off',
    required: true,
    placeholder: 'Cari desa, kecamatan, atau kota, misalnya Ngamprah',
  },
  {
    name: 'address',
    label: 'Alamat lengkap',
    type: 'textarea',
    autoComplete: 'street-address',
    required: true,
    placeholder: 'Nama jalan, nomor rumah, RT/RW, patokan',
  },
  { name: 'name', label: 'Nama penerima', type: 'text', autoComplete: 'name', required: true },
  {
    name: 'phone',
    label: 'Nomor WhatsApp',
    type: 'tel',
    autoComplete: 'tel',
    required: true,
    placeholder: '81234567890',
  },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', readOnly: true },
  {
    name: 'note',
    label: 'Catatan untuk penjual (opsional)',
    type: 'textarea',
    autoComplete: 'off',
  },
] as const

export type FieldName = (typeof FIELDS)[number]['name']
/** The chosen village's names, filled in from the search and shown read-only. */
export const AREA_PARTS = [
  ['village', 'Desa/kelurahan'],
  ['district', 'Kecamatan'],
  ['city', 'Kota/kabupaten'],
  ['province', 'Provinsi'],
  ['zipCode', 'Kode pos'],
] as const
export type AreaPart = (typeof AREA_PARTS)[number][0]
/** `areaLabel` and the parts are for display; `areaId` is what is sent. */
export type Form = Record<FieldName | 'areaLabel' | AreaPart, string>
export const EMPTY_FORM = {
  ...Object.fromEntries(FIELDS.map((field) => [field.name, ''])),
  ...Object.fromEntries(AREA_PARTS.map(([key]) => [key, ''])),
  areaLabel: '',
} as Form

export const isFormEmpty = (form: Form) => Object.values(form).every((value) => value.trim() === '')
