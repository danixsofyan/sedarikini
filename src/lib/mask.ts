export function mask(value: string | null | undefined): string {
  if (!value) return ''
  const visible = Math.min(4, Math.floor(value.length / 4))
  if (visible === 0) return '*'.repeat(value.length)
  return value.slice(0, visible) + '*'.repeat(value.length - visible * 2) + value.slice(-visible)
}
