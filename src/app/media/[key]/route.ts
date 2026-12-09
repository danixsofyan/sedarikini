import { readImage } from '@/server/services/media.service'

export async function GET(_request: Request, { params }: RouteContext<'/media/[key]'>) {
  const { key } = await params
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(key)) return new Response(null, { status: 404 })
  const image = await readImage(key)
  if (!image) return new Response(null, { status: 404 })
  return new Response(image.body, {
    headers: {
      'Content-Type': image.mimeType,
      'Content-Length': String(image.sizeBytes),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
