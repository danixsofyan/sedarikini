import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { safeEqual } from '@/lib/crypto'
import { logger } from '@/lib/logger'
import { requireUser } from '@/server/auth/session'
import {
  connectShopee,
  SHOPEE_STATE_COOKIE,
  SHOPEE_STATE_COOKIE_PATH,
} from '@/server/services/channel-sync.service'

export async function GET(request: NextRequest) {
  await requireUser('channels:manage')
  const expected = request.cookies.get(SHOPEE_STATE_COOKIE)?.value ?? ''
  ;(await cookies()).set(SHOPEE_STATE_COOKIE, '', { path: SHOPEE_STATE_COOKIE_PATH, maxAge: 0 })
  const state = request.nextUrl.searchParams.get('state') ?? ''
  const code = request.nextUrl.searchParams.get('code')
  const shopId = request.nextUrl.searchParams.get('shop_id')
  if (!expected || !safeEqual(state, expected) || !code || !shopId) {
    redirect('/admin/channels?status=failed')
  }
  try {
    await connectShopee(code, shopId)
  } catch (error) {
    logger.error({ event: 'shopee.connect_failed', err: error }, 'shopee connect failed')
    redirect('/admin/channels?status=failed')
  }
  redirect('/admin/channels?status=connected')
}
