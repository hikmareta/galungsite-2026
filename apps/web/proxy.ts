import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import { db } from "@galung/database";

export async function proxy(request: NextRequest) {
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
    "upgrade-insecure-requests",
  ].join("; ");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const firstSegment = request.nextUrl.pathname.split("/").filter(Boolean)[0];
  requestHeaders.set("x-galung-locale", firstSegment === "en" ? "en" : "id");
  if (
    request.method === "GET" &&
    !request.nextUrl.pathname.startsWith("/api/") &&
    !request.nextUrl.pathname.startsWith("/_next/")
  ) {
    try {
      const source = `${request.nextUrl.pathname}${request.nextUrl.search}`;
      const redirectRecord = await db.redirect.findFirst({
        where: { source, isActive: true },
        select: { destination: true, statusCode: true },
      });
      if (redirectRecord) {
        const location = new URL(redirectRecord.destination, request.url);
        const response = NextResponse.redirect(location, redirectRecord.statusCode);
        response.headers.set("Content-Security-Policy", csp);
        return response;
      }
    } catch {
      // Redirects are an enhancement; an unavailable database must not block the website.
    }
  }
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|opengraph-image.png).*)"],
};
