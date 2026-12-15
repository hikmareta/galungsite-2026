import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const PUBLIC_TAGS = [
  "cms:public",
  "cms:pages",
  "cms:articles",
  "cms:taxonomy",
  "cms:navigation",
  "cms:products",
  "cms:portfolio",
  "cms:downloads",
  "cms:settings",
] as const;
const revalidationRequests = new Map<string, number[]>();
const RATE_LIMIT = 120;
const RATE_WINDOW_MS = 60_000;

function validAuthorization(request: Request, secret: string) {
  const authorization = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const actualBytes = Buffer.from(authorization);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

function allowedRequest(request: Request) {
  const key = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (revalidationRequests.get(key) ?? []).filter(
    (timestamp) => now - timestamp < RATE_WINDOW_MS,
  );
  if (recent.length >= RATE_LIMIT) {
    revalidationRequests.set(key, recent);
    return false;
  }
  recent.push(now);
  revalidationRequests.set(key, recent);
  return true;
}

function response(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export async function POST(request: Request) {
  const secret = process.env.WEB_REVALIDATION_SECRET;
  if (!secret || secret.length < 32 || !validAuthorization(request, secret)) {
    return response({ error: "Tidak diizinkan." }, 401);
  }
  if (!allowedRequest(request)) {
    return response({ error: "Terlalu banyak permintaan." }, 429);
  }

  const rawBody = await request.text();
  if (rawBody.length > 8_192) return response({ error: "Payload terlalu besar." }, 413);
  let body: unknown = {};
  if (rawBody.trim()) {
    try {
      body = JSON.parse(rawBody);
    } catch {
      return response({ error: "Payload tidak valid." }, 400);
    }
  }
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !["reason", "entityType", "entityId"].includes(key))
  ) {
    return response({ error: "Payload tidak valid." }, 400);
  }
  const payload = body as Record<string, unknown>;
  for (const [key, maxLength] of [
    ["reason", 120],
    ["entityType", 80],
    ["entityId", 160],
  ] as const) {
    if (
      payload[key] !== undefined &&
      (typeof payload[key] !== "string" || payload[key].length > maxLength)
    ) {
      return response({ error: "Payload tidak valid." }, 400);
    }
  }

  try {
    for (const tag of PUBLIC_TAGS) revalidateTag(tag, { expire: 0 });

    // The root layout covers every public route. Explicit page patterns document
    // the public surfaces and ensure route-level caches are invalidated as well.
    revalidatePath("/", "layout");
    for (const path of [
      "/[slug]",
      "/[locale]/[[...path]]",
      "/id/[slug]",
      "/en/[slug]",
      "/articles",
      "/articles/[slug]",
      "/id/articles",
      "/id/articles/[slug]",
      "/en/articles",
      "/en/articles/[slug]",
      "/products",
      "/products/[slug]",
      "/id/products",
      "/id/products/[slug]",
      "/en/products",
      "/en/products/[slug]",
      "/portfolio",
      "/portfolio/[slug]",
      "/id/portfolio",
      "/id/portfolio/[slug]",
      "/en/portfolio",
      "/en/portfolio/[slug]",
      "/download",
      "/id/download",
      "/en/download",
      "/contact",
      "/id/contact",
      "/en/contact",
    ]) {
      revalidatePath(path, "page");
    }
    return response({
      revalidated: true,
      tags: PUBLIC_TAGS,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[Galung web] Public revalidation failed.", {
      error: error instanceof Error ? error.message : "unknown",
    });
    return response({ error: "Revalidation gagal." }, 500);
  }
}
