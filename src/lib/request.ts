export const REQUEST_ID_HEADER = 'x-request-id'

type HeaderReader = { get(name: string): string | null }

export function clientIp(headers: HeaderReader): string {
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'unknown'
  )
}

export function requestId(headers: HeaderReader): string | null {
  return headers.get(REQUEST_ID_HEADER)
}
