import { connection } from 'next/server'
import { env } from '@/lib/env'

export async function GET() {
  await connection()
  return Response.json(
    { status: 'ok', commit: env.VERCEL_GIT_COMMIT_SHA ?? env.GIT_COMMIT_SHA ?? 'local' },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
