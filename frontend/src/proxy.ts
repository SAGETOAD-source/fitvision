import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { landingThemeBoot } from "@/components/landing/landingThemePreference";
import { safeReturnPath } from "@/lib/auth_contracts";
import {
  SESSION_COOKIE,
  backendBaseUrl,
  clearSessionCookie,
} from "@/lib/server/backend_api";

// Every page gets a script nonce. Only the account routes need a login.
export const config = {
  matcher: ["/((?!api/|_next/|images/|vision/|models/|exercises_snapshot.json|favicon.ico).*)"],
};

// Allow only this exact, fixed bootstrap on the homepage; all other inline scripts still need their nonce.
const landingThemeHash = ` 'sha256-${createHash("sha256").update(landingThemeBoot).digest("base64")}'`;

const protectedPage = /^\/(onboarding|dashboard|history|profile)(?:\/|$)/;

function renderPage(request: NextRequest) {
  if (process.env.NODE_ENV !== "production") return NextResponse.next();
  const nonce = btoa(crypto.randomUUID());
  const policy = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    `script-src 'self' 'nonce-${nonce}' 'wasm-unsafe-eval'${request.nextUrl.pathname === "/" ? landingThemeHash : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    "font-src 'self' data:",
    "worker-src 'self' blob:",
    "connect-src 'self'",
  ].join("; ");
  // Next reads the request policy when applying nonces to its bootstrap scripts.
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

function redirectToLogin(request: NextRequest): NextResponse {
  const targetPath = safeReturnPath(
    `${request.nextUrl.pathname}${request.nextUrl.search}`
  );
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", targetPath);
  return NextResponse.redirect(loginUrl);
}

export async function proxy(request: NextRequest) {
  if (!protectedPage.test(request.nextUrl.pathname)) return renderPage(request);
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  // No session cookie -> redirect to /login?next=<safePath>
  if (!token) {
    return redirectToLogin(request);
  }

  try {
    const authRes = await fetch(`${backendBaseUrl()}/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    // Confirmed 401 -> clear cookie and redirect to /login?next=<safePath>
    if (authRes.status === 401) {
      const response = redirectToLogin(request);
      clearSessionCookie(response);
      return response;
    }

    // Backend 200 or backend 5xx/other error:
    // On 5xx, do NOT clear the cookie and do NOT redirect; let the page load and show a clear error.
    return renderPage(request);
  } catch {
    // Backend unreachable: do NOT clear the cookie and do NOT redirect; let the page show a clear error.
    return renderPage(request);
  }
}
