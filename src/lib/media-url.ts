export function mediaUrl(key: string): string
export function mediaUrl(key: string | null | undefined): string | null
export function mediaUrl(key: string | null | undefined) {
  return key == null ? null : `/media/${key}`
}
