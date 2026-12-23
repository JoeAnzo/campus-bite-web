// Next.js provides these classes for reading incoming requests and returning responses.
import { NextRequest, NextResponse } from 'next/server'

// Routes in this list can be opened without requiring an authenticated session.
const OPEN_PATHS = ['/login', '/signup', '/forgot-password', '/reset-password', '/verify-email', '/otp-preview', '/privacy-policy', '/copyright']
// Use the configured Django server URL, or fall back to the local development server.
const DJANGO_API_URL = process.env.DJANGO_API_URL ?? 'http://127.0.0.1:8000'

// This function runs as a Next.js proxy before the matching page is rendered.
export async function proxy(request: NextRequest) {
  // Extract the URL pathname, such as `/login` or `/profile`, from the request.
  const { pathname } = request.nextUrl

  // Check whether the requested pathname is an open route or a nested route under one.
  const isOpenPath = OPEN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))

  // Public routes do not need authentication, so allow the request to continue.
  if (isOpenPath) return NextResponse.next()

  // Read the access token from the browser cookie named `access-token`.
  const accessToken = request.cookies.get('access-token')?.value

  // If no token exists, the user is not signed in.
  if (!accessToken) {
    // Clone the original URL so the redirect keeps any required protocol or host settings.
    const loginUrl = request.nextUrl.clone()
    // Replace the requested path with the login page.
    loginUrl.pathname = '/login'
    loginUrl.search = ''
    // Return an HTTP redirect response to the login page.
    return NextResponse.redirect(loginUrl)
  }

  // Ask Django to validate the access token and retrieve the current user's session.
  const sessionResponse = await fetch(`${DJANGO_API_URL}/api/v1/auth/user/`, {
    // Send the token using the standard Bearer authentication header.
    headers: { Authorization: `Bearer ${accessToken}` },
    // Always make a fresh session request instead of using a cached response.
    cache: 'no-store',
    // Convert network and server-fetch failures into `null` instead of throwing here.
  }).catch(() => null)

  // A missing response or an unsuccessful status means the token is invalid or unavailable.
  if (!sessionResponse?.ok) {
    // Clone the original URL before changing it into a login redirect.
    const loginUrl = request.nextUrl.clone()
    // Direct the browser to the login page.
    loginUrl.pathname = '/login'
    loginUrl.search = '?error=session_invalid'
    // Redirect unauthenticated or invalid-session users to login.
    return NextResponse.redirect(loginUrl)
  }

  // The token passed validation, so allow Next.js to continue to the requested route.
  return NextResponse.next()
}

// Configure where this proxy is invoked.
export const config = {
  // Run for regular pages, but skip API routes, static Next.js resources, and image assets.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
