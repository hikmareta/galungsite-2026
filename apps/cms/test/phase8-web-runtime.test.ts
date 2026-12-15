import { beforeEach, describe, expect, it, vi } from "vitest";

const runtime = vi.hoisted(() => ({
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
  cacheDefinitions: [] as Array<{ keyParts: string[]; options: Record<string, unknown> }>,
  db: {
    pageTranslation: { findFirst: vi.fn() },
    menu: { findMany: vi.fn() },
    post: { findMany: vi.fn(), count: vi.fn() },
    category: { findMany: vi.fn() },
    tag: { findMany: vi.fn() },
  },
}));

vi.mock("next/cache", () => ({
  revalidateTag: runtime.revalidateTag,
  revalidatePath: runtime.revalidatePath,
  unstable_cache: (
    fn: (...args: unknown[]) => Promise<unknown>,
    keyParts: string[],
    options: Record<string, unknown>,
  ) => {
    runtime.cacheDefinitions.push({ keyParts, options });
    const values = new Map<string, unknown>();
    return async (...args: unknown[]) => {
      const key = JSON.stringify(args);
      if (!values.has(key)) values.set(key, await fn(...args));
      return values.get(key);
    };
  },
}));

vi.mock("@galung/database", () => ({ db: runtime.db }));

import { POST } from "../../web/app/api/revalidate/route";
import {
  getPublishedArticles,
  getPublishedPageBySlug,
} from "../../web/app/public-content";

const secret = "c".repeat(32);

function revalidationRequest(
  authorization: string | undefined,
  body?: unknown,
) {
  return new Request("https://galung.example/api/revalidate", {
    method: "POST",
    ...(authorization ? { headers: { authorization } } : {}),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

beforeEach(() => {
  process.env.WEB_REVALIDATION_SECRET = secret;
  runtime.revalidateTag.mockReset();
  runtime.revalidatePath.mockReset();
  runtime.db.pageTranslation.findFirst.mockReset();
  runtime.db.menu.findMany.mockReset();
  runtime.db.post.findMany.mockReset();
  runtime.db.post.count.mockReset();
  runtime.db.category.findMany.mockReset();
  runtime.db.tag.findMany.mockReset();
});

describe("Phase 8 web revalidation endpoint", () => {
  it("rejects missing and mismatched bearer tokens", async () => {
    const missing = await POST(revalidationRequest(undefined));
    const mismatch = await POST(revalidationRequest("Bearer wrong"));

    expect(missing.status).toBe(401);
    expect(mismatch.status).toBe(401);
    expect(runtime.revalidateTag).not.toHaveBeenCalled();
    expect(runtime.revalidatePath).not.toHaveBeenCalled();
  });

  it("invalidates public tags and route patterns with a valid server token", async () => {
    const response = await POST(
      revalidationRequest(`Bearer ${secret}`, {
        reason: "article-published",
        entityType: "Post",
        entityId: "post-1",
      }),
    );
    const payload = (await response.json()) as { revalidated: boolean; tags: string[] };

    expect(response.status).toBe(200);
    expect(payload.revalidated).toBe(true);
    expect(payload.tags).toContain("cms:public");
    expect(runtime.revalidateTag).toHaveBeenCalledWith("cms:articles", { expire: 0 });
    expect(runtime.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(runtime.revalidatePath).toHaveBeenCalledWith(
      "/articles/[slug]",
      "page",
    );
  });

  it("rejects malformed metadata without invoking cache invalidation", async () => {
    const response = await POST(
      revalidationRequest(`Bearer ${secret}`, { reason: { internal: true } }),
    );

    expect(response.status).toBe(400);
    expect(runtime.revalidateTag).not.toHaveBeenCalled();
  });
});

describe("Phase 8 public content cache", () => {
  it("deduplicates page reads and declares a five-minute invalidation policy", async () => {
    const page = {
      title: "Tentang Galung",
      slug: "tentang-galung",
      description: "Deskripsi",
      sections: [],
      page: { key: "about" },
    };
    runtime.db.pageTranslation.findFirst.mockResolvedValue(page);

    await expect(getPublishedPageBySlug("id", "tentang-galung")).resolves.toEqual(page);
    await expect(getPublishedPageBySlug("id", "tentang-galung")).resolves.toEqual(page);

    expect(runtime.db.pageTranslation.findFirst).toHaveBeenCalledTimes(1);
    expect(runtime.db.pageTranslation.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          locale: "id",
          slug: "tentang-galung",
           isPublished: true,
           page: { status: "PUBLISHED" },
        },
      }),
    );
    expect(
      runtime.cacheDefinitions.find(({ keyParts }) =>
        keyParts.includes("public-page-by-slug"),
      )?.options,
    ).toMatchObject({
      revalidate: 300,
      tags: ["cms:public", "cms:pages"],
    });
  });

  it("queries only published articles for a locale and reuses the cache", async () => {
    runtime.db.post.findMany.mockResolvedValue([]);

    await expect(getPublishedArticles("en")).resolves.toEqual([]);
    await expect(getPublishedArticles("en")).resolves.toEqual([]);

    expect(runtime.db.post.findMany).toHaveBeenCalledTimes(1);
    expect(runtime.db.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: "PUBLISHED",
           translations: { some: { locale: "en", isPublished: true } },
        },
      }),
    );
    expect(
      runtime.cacheDefinitions.find(({ keyParts }) =>
        keyParts.includes("public-published-articles"),
      )?.options,
    ).toMatchObject({
      revalidate: 300,
      tags: ["cms:public", "cms:articles", "cms:taxonomy"],
    });
  });
});
