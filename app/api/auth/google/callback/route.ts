// app/api/auth/google/callback/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const providerError = request.nextUrl.searchParams.get("error");
  const code = request.nextUrl.searchParams.get("code");
  const origin = request.nextUrl.origin;

  if (providerError) {
    const error = providerError === "access_denied" ? "google_cancelled" : "google_authorization_failed";
    return NextResponse.redirect(`${origin}/login?error=${error}`);
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  try {
    // Call your Django backend directly from the Next.js server
    const djangoRes = await fetch(`${process.env.DJANGO_API_URL}/api/v1/auth/google/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code }),
    });

    if (!djangoRes.ok) {
      const responseBody = await djangoRes.text();
      let errorMessage = "No error details returned";
      try {
        const data = JSON.parse(responseBody) as {
          detail?: unknown;
          error?: unknown;
          field?: unknown;
          message?: unknown;
          non_field_errors?: unknown;
        };
        const messages = [data.detail, data.error, data.message, data.non_field_errors]
          .flatMap((value) => Array.isArray(value) ? value : [value])
          .filter((value): value is string => typeof value === "string");
        const field = typeof data.field === "string" ? `${data.field}: ` : "";
        if (messages.length) errorMessage = `${field}${messages.join("; ")}`.slice(0, 500);
      } catch {
        errorMessage = "Django returned a non-JSON error response";
      }
      console.error("Google OAuth exchange rejected by Django", {
        status: djangoRes.status,
        message: errorMessage,
      });
      return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
    }

    const setCookies = djangoRes.headers.getSetCookie();
    const hasAccessToken = setCookies.some((cookie) => cookie.startsWith("access-token="));
    if (!hasAccessToken) {
      return NextResponse.redirect(`${origin}/login?error=oauth_session_missing`);
    }

    // Redirect back to the app after Django creates the authenticated session
    const response = NextResponse.redirect(`${origin}/`);

    // Forward Django's HTTP-only cookies (access, refresh, csrftoken) to the browser
    for (const cookie of setCookies) {
      response.headers.append("Set-Cookie", cookie);
    }

    return response;
  } catch (error) {
    console.error("OAuth callback error:", error);
    return NextResponse.redirect(`${origin}/login?error=server_error`);
  }
}
