// project/app/api/login/route.ts
import { NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'node:crypto'

const COOKIE = 'simsam_auth'

function sign(password: string): string | null {
  const secret = process.env.PORTAL_AUTH_SECRET
  if (!secret) return null
  return createHmac('sha256', secret).update(password).digest('hex')
}

export async function POST(request: Request) {
  const { password } = await request.json().catch(() => ({}))
  const given = typeof password === 'string' ? password : ''

  const expectedPassword = process.env.PORTAL_PASSWORD ?? '@nahipata'
  const a = sign(given)
  const b = sign(expectedPassword)

  const ok =
    a !== null && b !== null &&
    a.length === b.length &&
    timingSafeEqual(Buffer.from(a), Buffer.from(b))

  if (!ok) {
    await new Promise((r) => setTimeout(r, 500)) // slow down brute force
    return NextResponse.json({ error: 'bad password' }, { status: 401 })
  }

  const res = NextResponse.json({ ok: true })
  res.cookies.set(COOKIE, b!, {
    httpOnly: true,                                  // JS can't read it
    secure: process.env.NODE_ENV === 'production',   // HTTPS only on Vercel
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,                       // 30 days
  })
  return res
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 })
  return res
}