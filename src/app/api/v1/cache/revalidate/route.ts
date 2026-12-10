import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { safeEqual } from '@/lib/crypto'
import { env } from '@/lib/env'
import { ERROR_CODES, errorBody } from '@/lib/errors'
import { PRODUCTS_TAG } from '@/server/services/catalog.service'
import { POSTS_TAG } from '@/server/services/post.service'
import { SETTINGS_TAG } from '@/server/services/settings.service'

const TAGS = [POSTS_TAG, PRODUCTS_TAG, SETTINGS_TAG]

/** Expires the public caches after a database import (Content sync); guarded by CRON_SECRET. */
export async function POST(request: Request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? ''
  if (!env.CRON_SECRET || !safeEqual(token, env.CRON_SECRET)) {
    return NextResponse.json(errorBody(ERROR_CODES.unauthorized, 'Unauthorized'), { status: 401 })
  }
  // { expire: 0 }: the import happened outside Next.js, so stale pages must not be served.
  for (const tag of TAGS) revalidateTag(tag, { expire: 0 })
  return NextResponse.json(
    { data: { revalidated: TAGS } },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
