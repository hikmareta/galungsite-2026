import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { db } from "@galung/database";

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const webBaseUrl = process.env.WEB_BASE_URL ?? "http://localhost:3000";

test("page CRUD, bilingual slug scope, section persistence, preview and public rendering", async ({
  page,
  request,
}) => {
  test.setTimeout(480_000);
  expect(adminEmail).toBeTruthy();
  expect(adminPassword).toBeTruthy();

  const suffix = randomUUID().slice(0, 8);
  const key = `phase4-e2e-${suffix}`;
  const slug = `phase4-builder-${suffix}`;
  let pageId: string | undefined;

  try {
    await page.goto("/login");
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Email").fill(adminEmail!);
    await page.getByLabel("Password").fill(adminPassword!);
    const login = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/auth/login") && response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Masuk" }).click();
    expect((await login).status()).toBe(200);
    await page.goto("/pages");
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Key halaman").fill(key);
    await page.getByLabel("Judul awal").fill("Halaman builder uji");
    await page.getByLabel("Slug").fill(slug);
    await page.getByLabel("Bahasa").selectOption("id");
    const createResponse = page.waitForResponse(
      (response) => response.url().endsWith("/api/pages") && response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Buat draft" }).click();
    const createdResponse = await createResponse;
    expect(createdResponse.status()).toBe(201);
    pageId = ((await createdResponse.json()) as { page: { id: string } }).page.id;
    await expect(page.locator(".form-notice")).toContainText("Halaman dibuat sebagai draft.");

    const row = page.locator(".page-list-row").filter({ hasText: slug });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Edit" }).click();
    await page.getByRole("button", { name: "Tambah section" }).click();
    await page.getByRole("dialog").getByRole("button", { name: /Hero/ }).click();
    await page.getByRole("button", { name: "Tambah section" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Rich Text/ })
      .click();
    const firstTwoSections = page.locator("fieldset.section-card");
    await expect(firstTwoSections).toHaveCount(2);
    await firstTwoSections.nth(0).getByText("Edit konten section").click();
    await firstTwoSections.nth(1).getByText("Edit konten section").click();
    await firstTwoSections.nth(0).locator("input").nth(1).fill("Hero hasil Page Builder");
    await firstTwoSections.nth(0).locator("textarea").fill("Deskripsi hero");
    await firstTwoSections.nth(1).locator("input").first().fill("Konten rich text");
    await expect(page.locator("fieldset.section-card legend").first()).toHaveText("Hero");
    await page
      .locator("fieldset.section-card")
      .first()
      .getByRole("button", { name: "Hapus" })
      .click();
    await expect(page.locator("fieldset.section-card")).toHaveCount(1);
    await page.getByRole("button", { name: "Tambah section" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Rich Text/ })
      .click();
    const replacementRichText = page.locator("fieldset.section-card").nth(1);
    await replacementRichText.getByText("Edit konten section").click();
    await replacementRichText.locator("input").first().fill("Rich text yang disusun ulang");
    await expect(page.locator("fieldset.section-card legend").first()).toHaveText("Rich Text");
    const builderWidth = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(builderWidth.content).toBeLessThanOrEqual(builderWidth.viewport);
    const saveResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith(`/api/pages/${pageId}`) && response.request().method() === "PATCH",
    );
    await page.getByRole("button", { name: "Simpan draft" }).click();
    expect((await saveResponse).status()).toBe(200);
    await expect(page.locator("form.page-editor .form-notice")).toContainText(
      "Tersimpan sebagai revisi",
      {
        timeout: 30_000,
      },
    );

    const pagesResponse = await page.request.get("/api/pages");
    expect(pagesResponse.ok()).toBeTruthy();
    const createdPayload = (await pagesResponse.json()) as {
      pages: {
        id: string;
        key: string;
        createdAt: string;
        updatedAt: string;
        translations: { locale: string; sections: unknown }[];
      }[];
    };
    const created = createdPayload.pages.find((item) => item.key === key);
    expect(created).toBeTruthy();
    pageId = created!.id;
    expect(Number.isFinite(Date.parse(created!.createdAt))).toBe(true);
    expect(Number.isFinite(Date.parse(created!.updatedAt))).toBe(true);
    expect(created!.translations[0].locale).toBe("id");
    expect(
      (created!.translations[0].sections as { type: string }[]).map((section) => section.type),
    ).toEqual(["rich-text", "rich-text"]);

    const duplicateSlug = await page.request.post("/api/pages", {
      data: { key: `${key}-duplicate`, title: "Slug duplikat", slug, locale: "id" },
    });
    expect(duplicateSlug.status()).toBe(409);

    const sections = [
      {
        type: "hero",
        data: {
          eyebrow: "GALUNG",
          heading: "Semua section dirender",
          body: "Aman",
          image: "/hero.jpg",
          imageAlt: "Angklung",
          buttonLabel: "Lihat",
          buttonHref: "/id/tujuan",
        },
      },
      {
        type: "rich-text",
        data: {
          heading: "Rich text tersimpan",
          body: "Paragraf satu\n\nParagraf dua <script>window.bad=1</script>",
        },
      },
      {
        type: "image-text",
        data: {
          heading: "Image and text tersimpan",
          body: "Teks",
          image: "/story.jpg",
          imageAlt: "Pemain",
        },
      },
      {
        type: "image-gallery",
        data: {
          heading: "Galeri tersimpan",
          images: [{ src: "/gallery.jpg", alt: "Foto angklung" }],
        },
      },
      {
        type: "feature-cards",
        data: { heading: "Kartu tersimpan", cards: [{ title: "Belajar", body: "Bersama" }] },
      },
      {
        type: "statistics",
        data: { heading: "Statistik tersimpan", items: [{ value: "12", label: "Angklung" }] },
      },
      { type: "video-embed", data: { heading: "Video tersimpan", url: "https://youtu.be/abc123" } },
      { type: "quote", data: { quote: "Kutipan tersimpan", attribution: "Kontributor" } },
      {
        type: "cta",
        data: {
          heading: "CTA tersimpan",
          body: "Mulai",
          buttonLabel: "Buka",
          buttonHref: "/id/mulai",
        },
      },
      { type: "article-listing", data: { heading: "Artikel tersimpan", count: 4 } },
      {
        type: "faq",
        data: { heading: "FAQ tersimpan", items: [{ question: "Apa?", answer: "Ini." }] },
      },
      {
        type: "team-profile",
        data: {
          heading: "Tim tersimpan",
          members: [
            { name: "Ayu", role: "Kreator", bio: "Profil", image: "/ayu.jpg", imageAlt: "Ayu" },
          ],
        },
      },
    ];
    const update = await page.request.patch(`/api/pages/${pageId}`, {
      data: {
        locale: "id",
        title: "Halaman builder teruji",
        slug,
        description: "Deskripsi pengujian",
        sections,
      },
    });
    expect(update.status()).toBe(200);
    const updated = (await update.json()) as {
      page: {
        createdAt: string;
        updatedAt: string;
        translations: { locale: string; slug: string; sections: { type: string }[] }[];
        status: string;
      };
      version: number;
    };
    expect(updated.version).toBe(2);
    expect(Date.parse(updated.page.updatedAt)).toBeGreaterThanOrEqual(
      Date.parse(updated.page.createdAt),
    );
    expect(updated.page.translations.find((item) => item.locale === "id")?.sections).toHaveLength(
      12,
    );

    const english = await page.request.patch(`/api/pages/${pageId}`, {
      data: {
        locale: "en",
        title: "Builder acceptance page",
        slug,
        description: "English description",
        sections: [{ type: "hero", data: { heading: "English content" } }],
      },
    });
    expect(english.status()).toBe(200);
    expect(((await english.json()) as { version: number | null }).version).toBeNull();
    const persisted = await db.page.findUniqueOrThrow({
      where: { id: pageId },
      include: { translations: true },
    });
    expect(persisted.translations.map((translation) => translation.locale).sort()).toEqual([
      "en",
      "id",
    ]);
    expect(persisted.translations.find((translation) => translation.locale === "id")?.slug).toBe(
      slug,
    );
    expect(persisted.translations.find((translation) => translation.locale === "en")?.slug).toBe(
      slug,
    );

    const invalidSections = await page.request.patch(`/api/pages/${pageId}`, {
      data: { locale: "id", sections: [{ type: "script", data: { code: "alert(1)" } }] },
    });
    expect(invalidSections.status()).toBe(400);

    await page.goto("/pages");
    const statusRow = page.locator(".page-list-row").filter({ hasText: slug });
    const publish = page.waitForResponse(
      (response) =>
        response.url().endsWith(`/api/pages/${pageId}`) && response.request().method() === "PATCH",
    );
    await statusRow.getByLabel("Status").selectOption("PUBLISHED");
    expect((await publish).status()).toBe(200);
    const publishedResponse = await page.request.get(`/api/pages/${pageId}`);
    const published = (await publishedResponse.json()) as {
      page: { status: string; publishedAt: string | null };
    };
    expect(published.page.status).toBe("PUBLISHED");
    expect(published.page.publishedAt).toBeTruthy();

    const publicResponse = await request.get(`${webBaseUrl}/id/${slug}`);
    expect(publicResponse.status()).toBe(200);
    const publicHtml = await publicResponse.text();
    for (const heading of [
      "Semua section dirender",
      "Rich text tersimpan",
      "Image and text tersimpan",
      "Galeri tersimpan",
      "Kartu tersimpan",
      "Statistik tersimpan",
      "Video tersimpan",
      "Kutipan tersimpan",
      "CTA tersimpan",
      "Artikel tersimpan",
      "FAQ tersimpan",
      "Tim tersimpan",
    ]) {
      expect(publicHtml).toContain(heading);
    }
    expect(publicHtml).toContain("&lt;script&gt;window.bad=1&lt;/script&gt;");
    expect(publicHtml).not.toContain("<script>window.bad=1</script>");

    await page.goto(`/preview/${pageId}?locale=id`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Semua section dirender" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await page.setViewportSize({ width: 390, height: 844 });
    const previewWidth = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(previewWidth.content).toBeLessThanOrEqual(previewWidth.viewport);
    await page.goto(`${webBaseUrl}/id/${slug}`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Semua section dirender" })).toBeVisible();
    const publicWidth = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(publicWidth.content).toBeLessThanOrEqual(publicWidth.viewport);

    await page.goto("/pages");
    const draftRow = page.locator(".page-list-row").filter({ hasText: slug });
    const unpublish = page.waitForResponse(
      (response) =>
        response.url().endsWith(`/api/pages/${pageId}`) && response.request().method() === "PATCH",
    );
    await draftRow.getByLabel("Status").selectOption("DRAFT");
    expect((await unpublish).status()).toBe(200);
    const draftResponse = await page.request.get(`/api/pages/${pageId}`);
    const draft = (await draftResponse.json()) as {
      page: { status: string; publishedAt: string | null };
    };
    expect(draft.page.status).toBe("DRAFT");
    expect(draft.page.publishedAt).toBe(published.page.publishedAt);
    const unpublishedPublic = await request.get(`${webBaseUrl}/id/${slug}`);
    const unpublishedHtml = await unpublishedPublic.text();
    expect(unpublishedHtml).not.toContain("Semua section dirender");
    expect(unpublishedHtml).toMatch(/noindex|tidak ditemukan/i);

    const deleteRow = page.locator(".page-list-row").filter({ hasText: slug });
    page.once("dialog", (dialog) => dialog.accept());
    const deleteResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith(`/api/pages/${pageId}`) && response.request().method() === "DELETE",
    );
    await deleteRow.getByRole("button", { name: "Hapus" }).click();
    expect((await deleteResponse).status()).toBe(200);
    await expect(page.locator(".page-list-row").filter({ hasText: slug })).toHaveCount(0);
    expect(await db.page.findUnique({ where: { id: pageId } })).toBeNull();
    pageId = undefined;
  } finally {
    const ownedPages = await db.page.findMany({ where: { key }, select: { id: true } });
    for (const ownedPage of ownedPages) {
      await db.auditLog.deleteMany({ where: { entityType: "Page", entityId: ownedPage.id } });
      await db.contentRevision.deleteMany({
        where: { entityType: "Page", entityId: ownedPage.id },
      });
      await db.page.delete({ where: { id: ownedPage.id } });
    }
  }
});
