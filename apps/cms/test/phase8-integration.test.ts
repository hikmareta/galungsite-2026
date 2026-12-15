import { afterEach, describe, expect, it, vi } from "vitest";
import { publicSaveFeedback } from "../app/lib/revalidation-message";
import { revalidatePublicWebsite } from "../app/lib/revalidate-web";

const originalWebUrl = process.env.NEXT_PUBLIC_WEB_URL;
const originalSecret = process.env.WEB_REVALIDATION_SECRET;

afterEach(() => {
  vi.restoreAllMocks();
  if (originalWebUrl === undefined) delete process.env.NEXT_PUBLIC_WEB_URL;
  else process.env.NEXT_PUBLIC_WEB_URL = originalWebUrl;
  if (originalSecret === undefined) delete process.env.WEB_REVALIDATION_SECRET;
  else process.env.WEB_REVALIDATION_SECRET = originalSecret;
});

describe("Phase 8 CMS-to-web revalidation", () => {
  it("retries a failed request and reports the successful attempt", async () => {
    process.env.NEXT_PUBLIC_WEB_URL = "https://galung.example";
    process.env.WEB_REVALIDATION_SECRET = "a".repeat(32);
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ revalidated: true }), { status: 200 }));

    const result = await revalidatePublicWebsite({
      reason: "article-published",
      entityType: "Post",
      entityId: "post-1",
    });

    expect(result).toEqual({ ok: true, attempts: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [, init] = fetchMock.mock.calls[1] ?? [];
    expect((init as RequestInit).headers).toEqual({
      authorization: `Bearer ${"a".repeat(32)}`,
      "content-type": "application/json",
    });
    expect(JSON.parse(String((init as RequestInit).body))).toMatchObject({
      reason: "article-published",
      entityType: "Post",
      entityId: "post-1",
    });
  });

  it("keeps CMS writes independent when revalidation is not configured", async () => {
    delete process.env.NEXT_PUBLIC_WEB_URL;
    delete process.env.WEB_REVALIDATION_SECRET;
    const fetchMock = vi.spyOn(globalThis, "fetch");

    await expect(revalidatePublicWebsite()).resolves.toEqual({
      ok: false,
      attempts: 0,
      reason: "not_configured",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns a recoverable failure after exhausting all retry attempts", async () => {
    process.env.NEXT_PUBLIC_WEB_URL = "https://galung.example";
    process.env.WEB_REVALIDATION_SECRET = "b".repeat(32);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("website unavailable"));

    await expect(
      revalidatePublicWebsite({
        reason: "page-published",
        entityType: "Page",
        entityId: "page-1",
      }),
    ).resolves.toEqual({ ok: false, attempts: 3, reason: "request_failed" });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("gives the editor a recovery message when content was saved but the web was not refreshed", () => {
    expect(
      publicSaveFeedback(
        { revalidation: { ok: false, attempts: 3 } },
        "Artikel tersimpan.",
      ),
    ).toContain("Website publik belum diperbarui");
    expect(publicSaveFeedback({ revalidation: { ok: true, attempts: 1 } }, "Artikel tersimpan.")).toBe(
      "Artikel tersimpan.",
    );
  });
});
