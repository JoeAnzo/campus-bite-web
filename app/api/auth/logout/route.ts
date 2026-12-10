import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ detail: 'Logged out' })
  const expired = 'Max-Age=0; Path=/; HttpOnly; SameSite=Lax'
  response.headers.append('set-cookie', `access-token=${expired}`)
  response.headers.append('set-cookie', `refresh-token=${expired}`)
  return response
}
