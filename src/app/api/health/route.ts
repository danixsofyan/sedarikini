import { env } from '@/lib/env'

export const dynamic = 'force-dynamic'

export function GET() {
  return Response.json(
    { status: 'ok', commit: env.VERCEL_GIT_COMMIT_SHA ?? 'local' },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
