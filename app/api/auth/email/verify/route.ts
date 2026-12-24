import { NextRequest, NextResponse } from 'next/server'

const DJANGO_API_URL = process.env.DJANGO_API_URL ?? 'http://127.0.0.1:8000'

export async function POST(request: NextRequest) {
  const upstream = await fetch(`${DJANGO_API_URL}/api/v1/auth/email/verify/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: await request.text(),
  })

  const response = NextResponse.json(await upstream.json().catch(() => ({})), {
    status: upstream.status,
  })

  for (const cookie of upstream.headers.getSetCookie()) {
    response.headers.append('set-cookie', cookie)
  }

  return response
}