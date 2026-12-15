import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { db } from "@galung/database";

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const webBaseUrl = process.env.WEB_BASE_URL ?? "http://localhost:3000";

async function signIn(page: Page) {
  const response = await page.request.post("/api/auth/login", {
    data: { email: adminEmail, password: adminPassword },
  });
  expect(response.status()).toBe(200);
  await page.goto("/dashboard");
}

test("publishes, updates, and unpublishes through the cached public route", async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(180_000);
  expect(adminEmail).toBeTruthy();
  expect(adminPassword).toBeTruthy();

  const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
  const key = `phase8-publishing-${suffix}`;
  const slug = `phase8-publishing-${suffix}`;
  let pageId: string | undefined;

  try {
    await signIn(page);

    const createdResponse = await page.request.post("/api/pages", {
      data: {
        key,
        title: "Fase 8 draft awal",
        slug,
        locale: "id",
        sections: [{ type: "hero", data: { heading: "Draft fase 8" } }],
      },
    });
    expect(createdResponse.status()).toBe(201);
    const created = (await createdResponse.json()) as {
      page: { id: string };
      revalidation: { ok: boolean };
    };
    expect(created.revalidation.ok).toBe(true);
    pageId = created.page.id;

    // This miss is intentionally cached before publication.
    const unpublishedPublic = await request.get(`${webBaseUrl}/id/${slug}`);
    const unpublishedHtml = await unpublishedPublic.text();
    expect(unpublishedHtml).not.toContain("Published fase 8 terbaru");
    expect(unpublishedHtml).toMatch(/noindex|tidak ditemukan/i);

    await page.goto(`/preview/${pageId}?locale=id`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Draft fase 8" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

    const updatedDraft = await page.request.patch(`/api/pages/${pageId}`, {
      data: {
        locale: "id",
        title: "Fase 8 draft terbaru",
        slug,
        sections: [{ type: "hero", data: { heading: "Draft fase 8 terbaru" } }],
      },
    });
    expect(updatedDraft.status()).toBe(200);
    expect(((await updatedDraft.json()) as { revalidation: { ok: boolean } }).revalidation.ok).toBe(
      true,
    );
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Draft fase 8 terbaru" })).toBeVisible();

    const anonymousContext = await browser.newContext({
      baseURL: process.env.CMS_BASE_URL ?? "http://localhost:3001",
    });
    const anonymous = await anonymousContext.newPage();
    await anonymous.goto(`/preview/${pageId}?locale=id`);
    await expect(anonymous).toHaveURL(/\/login$/);
    await anonymousContext.close();

    const publishedResponse = await page.request.patch(`/api/pages/${pageId}`, {
      data: { status: "PUBLISHED" },
    });
    expect(publishedResponse.status()).toBe(200);
    expect(
      ((await publishedResponse.json()) as { revalidation: { ok: boolean } }).revalidation.ok,
    ).toBe(true);
    const publishedPage = await request.get(`${webBaseUrl}/id/${slug}`);
    expect(publishedPage.status()).toBe(200);
    expect(await publishedPage.text()).toContain("Draft fase 8 terbaru");

    const updatedPublishedResponse = await page.request.patch(`/api/pages/${pageId}`, {
      data: {
        locale: "id",
        title: "Fase 8 published diperbarui",
        slug,
        sections: [{ type: "hero", data: { heading: "Published fase 8 terbaru" } }],
      },
    });
    expect(updatedPublishedResponse.status()).toBe(200);
    expect(
      ((await updatedPublishedResponse.json()) as { revalidation: { ok: boolean } }).revalidation
        .ok,
    ).toBe(true);
    const updatedPublicPage = await request.get(`${webBaseUrl}/id/${slug}`);
    expect(updatedPublicPage.status()).toBe(200);
    expect(await updatedPublicPage.text()).toContain("Published fase 8 terbaru");

    const unpublishedResponse = await page.request.patch(`/api/pages/${pageId}`, {
      data: { status: "DRAFT" },
    });
    expect(unpublishedResponse.status()).toBe(200);
    expect(
      ((await unpublishedResponse.json()) as { revalidation: { ok: boolean } }).revalidation.ok,
    ).toBe(true);
    const draftPublic = await request.get(`${webBaseUrl}/id/${slug}`);
    const draftPublicHtml = await draftPublic.text();
    expect(draftPublicHtml).not.toContain("Draft fase 8");
    expect(draftPublicHtml).toMatch(/noindex|tidak ditemukan/i);

    const missingToken = await request.post(`${webBaseUrl}/api/revalidate`, { data: {} });
    expect(missingToken.status()).toBe(401);
  } finally {
    if (pageId) {
      await db.auditLog.deleteMany({ where: { entityType: "Page", entityId: pageId } });
      await db.contentRevision.deleteMany({ where: { entityType: "Page", entityId: pageId } });
      await db.page.delete({ where: { id: pageId } }).catch(() => undefined);
    }
  }
});
