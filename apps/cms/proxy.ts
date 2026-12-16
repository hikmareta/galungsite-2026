import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { randomBytes } from "node:crypto";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function hasInvalidMutationOrigin(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith("/api/") || !MUTATING_METHODS.has(request.method))
    return false;

  const allowedOrigins = new Set([request.nextUrl.origin]);
  const configuredCmsUrl = process.env.NEXT_PUBLIC_CMS_URL;
  if (configuredCmsUrl) {
    try {
      allowedOrigins.add(new URL(configuredCmsUrl).origin);
    } catch {
      // An invalid public URL is handled by the application configuration checks.
    }
  }

  const origin = request.headers.get("origin");
  if (origin) return !allowedOrigins.has(origin);

  const referer = request.headers.get("referer");
  if (!referer) return true;
  try {
    return !allowedOrigins.has(new URL(referer).origin);
  } catch {
    return true;
  }
}

export function proxy(request: NextRequest) {
  const nonce = randomBytes(16).toString("base64");
  const developmentScriptPolicy = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${developmentScriptPolicy}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https:",
    "media-src 'self' blob: https:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  if (hasInvalidMutationOrigin(request)) {
    const response = NextResponse.json(
      { error: "Origin request tidak diizinkan." },
      { status: 403, headers: { "cache-control": "no-store" } },
    );
    response.headers.set("Content-Security-Policy", csp);
    return response;
  }
  const isProtectedRoute =
    request.nextUrl.pathname === "/dashboard" ||
    request.nextUrl.pathname.startsWith("/dashboard/") ||
    request.nextUrl.pathname.startsWith("/users");
  if (isProtectedRoute && !request.cookies.has("galung_session")) {
    const response = NextResponse.redirect(new URL("/login", request.url));
    response.headers.set("Content-Security-Policy", csp);
    return response;
  }
  if (request.nextUrl.pathname === "/login" && request.cookies.has("galung_session")) {
    const response = NextResponse.redirect(new URL("/dashboard", request.url));
    response.headers.set("Content-Security-Policy", csp);
    return response;
  }
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  if (request.nextUrl.pathname === "/preview" || request.nextUrl.pathname.startsWith("/preview/")) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
