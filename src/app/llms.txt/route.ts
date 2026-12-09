import { llmsIndex } from '@/server/services/geo.service'

export async function GET() {
  return new Response(await llmsIndex(), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
