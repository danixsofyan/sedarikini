import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { rejectWithoutCronSecret } from '@/server/http/respond'
import { PRODUCTS_TAG } from '@/server/services/catalog.service'
import { POSTS_TAG } from '@/server/services/post.service'
import { SETTINGS_TAG } from '@/server/services/settings.service'

const TAGS = [POSTS_TAG, PRODUCTS_TAG, SETTINGS_TAG]

/** Expires the public caches after a database import (Content sync); guarded by CRON_SECRET. */
export async function POST(request: Request) {
  const rejected = rejectWithoutCronSecret(request)
  if (rejected) return rejected
  // 'max' serves the old page once while it rebuilds in the background. Expiring at once made
  // every visitor wait for the rebuild of all pages after an import, up to the 50-second limit.
  for (const tag of TAGS) revalidateTag(tag, 'max')
  return NextResponse.json(
    { data: { revalidated: TAGS } },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
