import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
export function proxy(request: NextRequest) {
  const protectedPath = request.nextUrl.pathname === "/" || request.nextUrl.pathname.startsWith("/users");
  if (protectedPath && !request.cookies.has("galung_session")) return NextResponse.redirect(new URL("/login", request.url));
  if (request.nextUrl.pathname === "/login" && request.cookies.has("galung_session")) return NextResponse.redirect(new URL("/", request.url));
  return NextResponse.next();
}
export const config = { matcher: ["/", "/login", "/users/:path*"] };
