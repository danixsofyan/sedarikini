import { IMAGE_WIDTHS, readImage, readResizedImage } from '@/server/services/media.service'

const CACHE = 'public, max-age=31536000, s-maxage=31536000, immutable'

export async function GET(request: Request, { params }: RouteContext<'/media/[key]'>) {
  const { key } = await params
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(key)) return new Response(null, { status: 404 })
  const width = new URL(request.url).searchParams.get('w')
  if (width !== null) {
    if (!IMAGE_WIDTHS.has(Number(width))) return new Response(null, { status: 400 })
    const resized = await readResizedImage(key, Number(width))
    if (!resized) return new Response(null, { status: 404 })
    return new Response(new Uint8Array(resized), {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': CACHE,
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }
  const image = await readImage(key)
  if (!image) return new Response(null, { status: 404 })
  return new Response(image.body, {
    headers: {
      'Content-Type': image.mimeType,
      'Content-Length': String(image.sizeBytes),
      'Cache-Control': CACHE,
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
