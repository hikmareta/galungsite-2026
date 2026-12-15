import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@galung/database";

export async function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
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
        return NextResponse.redirect(location, redirectRecord.statusCode);
      }
    } catch {
      // Redirects are an enhancement; an unavailable database must not block the website.
    }
  }
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|opengraph-image.png).*)"],
};
