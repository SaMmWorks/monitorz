// project/proxy.ts
import { NextResponse, type NextRequest } from 'next/server'
import { createHmac, timingSafeEqual } from 'node:crypto'

const COOKIE = 'simsam_auth'

function expectedCookie(): string | null {
  const secret = process.env.PORTAL_AUTH_SECRET
  if (!secret) return null
  const password = process.env.PORTAL_PASSWORD ?? '@nahipata'
  return createHmac('sha256', secret).update(password).digest('hex')
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // These never need a cookie
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/login') ||
    pathname === '/login' ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next()
  }

  const cookie = request.cookies.get(COOKIE)?.value ?? ''
  const expected = expectedCookie()

  const ok =
    expected !== null &&
    cookie.length === expected.length &&
    timingSafeEqual(Buffer.from(cookie), Buffer.from(expected))

  if (ok) return NextResponse.next()

  // No/invalid cookie → serve the login page (URL bar keeps the original address)
  return NextResponse.rewrite(new URL('/login', request.url))
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
}