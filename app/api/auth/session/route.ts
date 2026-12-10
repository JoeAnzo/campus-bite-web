import { NextRequest, NextResponse } from 'next/server'

const DJANGO_API_URL = process.env.DJANGO_API_URL ?? 'http://127.0.0.1:8000'

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get('access-token')?.value

  if (!accessToken) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }

  const upstream = await fetch(`${DJANGO_API_URL}/api/v1/auth/user/`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  })

  if (!upstream.ok) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }

  return NextResponse.json({ authenticated: true, user: await upstream.json() })
}
