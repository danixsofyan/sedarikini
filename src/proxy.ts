import { NextResponse, type NextRequest } from 'next/server'
import { isProduction } from '@/lib/env'
import { REQUEST_ID_HEADER } from '@/lib/request'

const VISITOR_COOKIE = 'sdk_visitor'
const SESSION_COOKIE = 'sdk_session'
const PUBLIC_ADMIN_PATHS = new Set([
  '/admin/login',
  '/admin/forgot-password',
  '/admin/reset-password',
])

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (
    pathname.startsWith('/admin') &&
    !PUBLIC_ADMIN_PATHS.has(pathname) &&
    !request.cookies.has(SESSION_COOKIE)
  ) {
    return NextResponse.redirect(new URL('/admin/login', request.url))
  }

  const requestHeaders = new Headers(request.headers)
  const id = requestHeaders.get(REQUEST_ID_HEADER) || crypto.randomUUID()
  requestHeaders.set(REQUEST_ID_HEADER, id)

  const visitor = request.cookies.get(VISITOR_COOKIE)?.value
  if (!visitor) {
    const fresh = crypto.randomUUID()
    request.cookies.set(VISITOR_COOKIE, fresh)
    requestHeaders.set('cookie', request.cookies.toString())
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set(REQUEST_ID_HEADER, id)
  if (!visitor) {
    response.cookies.set(VISITOR_COOKIE, request.cookies.get(VISITOR_COOKIE)!.value, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    })
  }
  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|media/|icon.png|apple-icon.png|avatar.png|logo|robots.txt|sitemap.xml|llms).*)',
  ],
}
