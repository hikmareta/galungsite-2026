import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function validAuthorization(request: Request, secret: string) {
  const authorization = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const actualBytes = Buffer.from(authorization);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

export async function POST(request: Request) {
  const secret = process.env.WEB_REVALIDATION_SECRET;
  if (!secret || secret.length < 32 || !validAuthorization(request, secret)) {
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  }

  // Public routes currently query fresh CMS data on each request. Invalidating
  // the root layout also clears any route-level cache added in future releases.
  revalidatePath("/", "layout");
  return NextResponse.json({ revalidated: true });
}
