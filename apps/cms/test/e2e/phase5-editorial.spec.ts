import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { db } from "@galung/database";
import { getSupabaseAdmin } from "@galung/database/supabase";

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const webBaseUrl = process.env.WEB_BASE_URL ?? "http://localhost:3000";

async function signIn(page: Page, email: string, password: string) {
  const response = await page.request.post("/api/auth/login", {
    data: { email, password },
  });
  expect(response.status()).toBe(200);
  await page.goto("/dashboard");
}

test("article workflow, taxonomy CRUD, locale slugs, revisions, and Editor access", async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(480_000);
  expect(adminEmail).toBeTruthy();
  expect(adminPassword).toBeTruthy();

  const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
  const categorySlug = `phase5-category-${suffix}`;
  const updatedCategorySlug = `phase5-category-updated-${suffix}`;
  const tagSlug = `phase5-tag-${suffix}`;
  const updatedTagSlug = `phase5-tag-updated-${suffix}`;
  const articleSlug = `phase5-article-${suffix}`;
  const secondArticleSlug = `phase5-related-${suffix}`;
  const editorEmail = `phase5-editor-${suffix}@example.invalid`;
  const editorPassword = `Temp-Phase5-Editor-${suffix}-2026!`;
  let categoryId: string | undefined;
  let tagId: string | undefined;
  let articleId: string | undefined;
  let secondArticleId: string | undefined;
  let featuredMediaId: string | undefined;
  let uploadedPdfId: string | undefined;
  let uploadedPrivateMediaId: string | undefined;
  let mediaFolderId: string | undefined;
  let mediaReferencePageId: string | undefined;
  let editorId: string | undefined;
  const editorArticleIds: string[] = [];
  const createdMediaIds: string[] = [];
  const mediaObjectRemovedByApi = new Set<string>();
  const editorCategoryIds: string[] = [];
  const editorTagIds: string[] = [];
  const createdArticleIds: string[] = [];
  const createdCategoryIds: string[] = [];
  const createdTagIds: string[] = [];
  let editorContext: BrowserContext | undefined;
  const validPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jO8kAAAAASUVORK5CYII=",
    "base64",
  );

  try {
    await signIn(page, adminEmail!, adminPassword!);
    await page.goto("/articles");
    const uploadResponse = await page.request.post("/api/media", {
      multipart: {
        file: {
          name: `angklung-${suffix}.png`,
          mimeType: "image/png",
          buffer: validPng,
        },
        altText: "Alt awal",
        caption: "Caption awal",
      },
    });
    expect(uploadResponse.status()).toBe(201);
    const uploadedMedia = (await uploadResponse.json()).media;
    featuredMediaId = uploadedMedia.id as string;
    createdMediaIds.push(featuredMediaId);
    expect(uploadedMedia.size).toBe(validPng.length);
    expect(uploadedMedia.checksum).toMatch(/^[a-f0-9]{64}$/);
    expect(uploadedMedia.url).toContain("/storage/v1/object/public/");
    expect((await page.request.get(uploadedMedia.url)).status()).toBe(200);
    expect((await db.media.findUniqueOrThrow({ where: { id: featuredMediaId } })).size).toBe(
      validPng.length,
    );

    const pdfUpload = await page.request.post("/api/media", {
      multipart: {
        file: {
          name: `guide-${suffix}.pdf`,
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n%%EOF"),
        },
      },
    });
    expect(pdfUpload.status()).toBe(201);
    const uploadedPdf = (await pdfUpload.json()).media;
    uploadedPdfId = uploadedPdf.id as string;
    createdMediaIds.push(uploadedPdfId);
    expect(uploadedPdf.bucket).toBe("private-media");
    expect(uploadedPdf.url).toBeNull();
    const privatePdfPreview = await page.request.get(`/api/media/${uploadedPdfId}`);
    expect(privatePdfPreview.status()).toBe(200);
    expect(new URL((await privatePdfPreview.json()).url).searchParams.get("token")).toBeTruthy();

    const privateUpload = await page.request.post("/api/media", {
      multipart: {
        file: {
          name: `private-${suffix}.png`,
          mimeType: "image/png",
          buffer: validPng,
        },
        private: "true",
      },
    });
    expect(privateUpload.status()).toBe(201);
    uploadedPrivateMediaId = (await privateUpload.json()).media.id as string;
    createdMediaIds.push(uploadedPrivateMediaId);
    const privatePreview = await page.request.get(`/api/media/${uploadedPrivateMediaId}`);
    expect(privatePreview.status()).toBe(200);
    const privatePreviewUrl = (await privatePreview.json()).url as string;
    expect(new URL(privatePreviewUrl).searchParams.get("token")).toBeTruthy();
    expect((await page.request.get(privatePreviewUrl)).status()).toBe(200);
    const forbiddenPrivatePreview = await request.get(
      `${process.env.CMS_BASE_URL ?? "http://localhost:3001"}/api/media/${uploadedPrivateMediaId}`,
    );
    expect(forbiddenPrivatePreview.status()).toBe(403);
    const anonymousMediaResponse = await request.get(
      `${process.env.CMS_BASE_URL ?? "http://localhost:3001"}/api/media`,
    );
    expect(anonymousMediaResponse.status()).toBe(403);
    const invalidMimeUpload = await page.request.post("/api/media", {
      multipart: {
        file: {
          name: `script-${suffix}.svg`,
          mimeType: "image/svg+xml",
          buffer: Buffer.from('<svg onload="alert(1)"></svg>'),
        },
      },
    });
    expect(invalidMimeUpload.status()).toBe(415);
    const mismatchedExtensionUpload = await page.request.post("/api/media", {
      multipart: {
        file: {
          name: `image-${suffix}.pdf`,
          mimeType: "image/png",
          buffer: Buffer.from("not a PNG file"),
        },
      },
    });
    expect(mismatchedExtensionUpload.status()).toBe(400);
    const oversizedUpload = await page.request.post("/api/media", {
      multipart: {
        file: {
          name: `large-${suffix}.png`,
          mimeType: "image/png",
          buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
        },
      },
    });
    expect(oversizedUpload.status()).toBe(413);
    const activePdfUpload = await page.request.post("/api/media", {
      multipart: {
        file: {
          name: `active-${suffix}.pdf`,
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF-1.7\n1 0 obj << /OpenAction 2 0 R >> endobj\n%%EOF"),
        },
      },
    });
    expect(activePdfUpload.status()).toBe(415);
    const infectedPngUpload = await page.request.post("/api/media", {
      multipart: {
        file: {
          name: `infected-${suffix}.png`,
          mimeType: "image/png",
          buffer: Buffer.concat([validPng, Buffer.from("EICAR-STANDARD-ANTIVIRUS-TEST-FILE")]),
        },
      },
    });
    expect(infectedPngUpload.status()).toBe(422);

    const folderCreate = await page.request.post("/api/media/folders", {
      data: { name: `Phase 5 ${suffix}` },
    });
    expect(folderCreate.status()).toBe(201);
    mediaFolderId = (await folderCreate.json()).folder.id as string;
    const mediaMetadata = await page.request.patch(`/api/media/${featuredMediaId}`, {
      data: {
        altText: "Alt text disimpan",
        caption: "Caption disimpan",
        folderId: mediaFolderId,
      },
    });
    expect(mediaMetadata.status()).toBe(200);
    const savedMedia = await db.media.findUniqueOrThrow({ where: { id: featuredMediaId } });
    expect(savedMedia.altText).toBe("Alt text disimpan");
    expect(savedMedia.caption).toBe("Caption disimpan");
    expect(savedMedia.folderId).toBe(mediaFolderId);
    const signedAfterMove = await page.request.get(`/api/media/${uploadedPrivateMediaId}`);
    expect(signedAfterMove.status()).toBe(200);
    const unauthorizedFolderDelete = await request.delete(
      `${process.env.CMS_BASE_URL ?? "http://localhost:3001"}/api/media/folders?id=${mediaFolderId}`,
    );
    expect(unauthorizedFolderDelete.status()).toBe(403);

    for (const type of ["categories", "tags"] as const) {
      const invalidName = await page.request.post(`/api/taxonomy/${type}`, {
        data: { name: "   ", slug: `invalid-${suffix}` },
      });
      expect(invalidName.status(), `${type} rejects empty names`).toBe(400);
      const invalidSlug = await page.request.post(`/api/taxonomy/${type}`, {
        data: { name: "Invalid slug", slug: `Bad Slug ${suffix}` },
      });
      expect(invalidSlug.status(), `${type} rejects malformed slugs`).toBe(400);
    }

    const categoryCreate = await page.request.post("/api/taxonomy/categories", {
      data: { name: `Kategori fase 5 ${suffix}`, slug: categorySlug, description: "Kategori tes." },
    });
    expect(categoryCreate.status()).toBe(201);
    categoryId = (await categoryCreate.json()).item.id as string;
    createdCategoryIds.push(categoryId);
    const categoryDuplicate = await page.request.post("/api/taxonomy/categories", {
      data: { name: "Duplikat", slug: categorySlug },
    });
    expect(categoryDuplicate.status()).toBe(409);
    const categoryUpdate = await page.request.patch("/api/taxonomy/categories", {
      data: { id: categoryId, name: `Kategori diperbarui ${suffix}`, slug: updatedCategorySlug },
    });
    expect(categoryUpdate.status()).toBe(200);

    const tagCreate = await page.request.post("/api/taxonomy/tags", {
      data: { name: `Tag fase 5 ${suffix}`, slug: tagSlug },
    });
    expect(tagCreate.status()).toBe(201);
    tagId = (await tagCreate.json()).item.id as string;
    createdTagIds.push(tagId);
    const tagDuplicate = await page.request.post("/api/taxonomy/tags", {
      data: { name: "Duplikat", slug: tagSlug },
    });
    expect(tagDuplicate.status()).toBe(409);
    const tagUpdate = await page.request.patch("/api/taxonomy/tags", {
      data: { id: tagId, name: `Tag diperbarui ${suffix}`, slug: updatedTagSlug },
    });
    expect(tagUpdate.status()).toBe(200);

    const createArticle = await page.request.post("/api/articles", {
      data: {
        locale: "id",
        title: `Artikel fase 5 ${suffix}`,
        slug: articleSlug,
        excerpt: "Ringkasan awal.",
        html: "<h2>Konten awal</h2><p>Struktur rich text.</p>",
        featuredImageId: featuredMediaId,
        categoryIds: [categoryId],
        tagIds: [tagId],
      },
    });
    expect(createArticle.status()).toBe(201);
    const articleResponse = (await createArticle.json()).article;
    articleId = articleResponse.id as string;
    createdArticleIds.push(articleId);
    expect(articleResponse.author.id).toBeTruthy();
    expect(articleResponse.featuredImage.id).toBe(featuredMediaId);
    expect(articleResponse.categories[0].category.id).toBe(categoryId);
    expect(articleResponse.tags[0].tag.id).toBe(tagId);

    const duplicateSlug = await page.request.post("/api/articles", {
      data: { locale: "id", title: "Artikel duplikat", slug: articleSlug },
    });
    expect(duplicateSlug.status()).toBe(409);

    const firstUpdate = await page.request.patch(`/api/articles/${articleId}`, {
      data: {
        locale: "id",
        title: `Artikel diperbarui ${suffix}`,
        slug: articleSlug,
        excerpt: "Ringkasan diperbarui.",
        html: `<h2>Heading tersimpan</h2><p><strong>Tebal</strong><em>Miring</em><a href="https://galung.id">Tautan</a></p><ol><li>Langkah pertama</li></ol><blockquote>Kutipan</blockquote><figure><img src="${uploadedMedia.url}" alt="Angklung"><figcaption>Caption rich text</figcaption></figure><p onclick="alert(1)">Aman</p><script>alert(1)</script>`,
        categoryIds: [categoryId],
        tagIds: [tagId],
      },
    });
    expect(firstUpdate.status()).toBe(200);
    const firstUpdateBody = (await firstUpdate.json()).article.translations.find(
      (translation: { locale: string }) => translation.locale === "id",
    ).body;
    expect(firstUpdateBody.html).toContain("<h2>Heading tersimpan</h2>");
    expect(firstUpdateBody.html).toContain("<strong>Tebal</strong>");
    expect(firstUpdateBody.html).toContain("<em>Miring</em>");
    expect(firstUpdateBody.html).toContain("<ol>");
    expect(firstUpdateBody.html).toContain("<blockquote>Kutipan</blockquote>");
    expect(firstUpdateBody.html).toContain("<figcaption>Caption rich text</figcaption>");
    expect(firstUpdateBody.html).not.toContain("<script");
    expect(firstUpdateBody.html).not.toContain("onclick");

    const englishTranslation = await page.request.patch(`/api/articles/${articleId}`, {
      data: {
        locale: "en",
        title: `English article ${suffix}`,
        slug: articleSlug,
        excerpt: "English summary.",
        html: "<h2>Saved English structure</h2><p>Round trip.</p>",
      },
    });
    expect(englishTranslation.status()).toBe(200);
    const reopenedArticle = await page.request.get(`/api/articles/${articleId}`);
    expect(reopenedArticle.status()).toBe(200);
    expect((await reopenedArticle.json()).article.featuredImage.id).toBe(featuredMediaId);
    expect(
      (await reopenedArticle.json()).article.translations.find(
        (translation: { locale: string }) => translation.locale === "en",
      ).body.html,
    ).toContain("<h2>Saved English structure</h2>");
    const translations = (
      await db.post.findUniqueOrThrow({
        where: { id: articleId },
        include: { translations: true },
      })
    ).translations;
    expect(translations.map(({ locale }) => locale).sort()).toEqual(["en", "id"]);

    const secondCreate = await page.request.post("/api/articles", {
      data: {
        locale: "id",
        title: `Artikel terkait ${suffix}`,
        slug: secondArticleSlug,
        html: "<p>Artikel kedua.</p>",
      },
    });
    expect(secondCreate.status()).toBe(201);
    secondArticleId = (await secondCreate.json()).article.id as string;
    createdArticleIds.push(secondArticleId);
    const relatedUpdate = await page.request.patch(`/api/articles/${articleId}`, {
      data: { relatedIds: [secondArticleId] },
    });
    expect(relatedUpdate.status()).toBe(200);
    expect((await relatedUpdate.json()).article.relatedTo[0].id).toBe(secondArticleId);

    const categoryInUse = await page.request.delete(
      `/api/taxonomy/categories?id=${encodeURIComponent(categoryId)}`,
    );
    expect(categoryInUse.status()).toBe(409);
    const tagInUse = await page.request.delete(
      `/api/taxonomy/tags?id=${encodeURIComponent(tagId)}`,
    );
    expect(tagInUse.status()).toBe(409);
    const articleFeaturedMediaDelete = await page.request.delete(`/api/media/${featuredMediaId}`);
    expect(articleFeaturedMediaDelete.status()).toBe(409);
    const detachFeaturedImage = await page.request.patch(`/api/articles/${articleId}`, {
      data: { featuredImageId: null },
    });
    expect(detachFeaturedImage.status()).toBe(200);
    const articleBodyMediaDelete = await page.request.delete(`/api/media/${featuredMediaId}`);
    expect(articleBodyMediaDelete.status()).toBe(409);
    const restoreFeaturedImage = await page.request.patch(`/api/articles/${articleId}`, {
      data: { featuredImageId: featuredMediaId },
    });
    expect(restoreFeaturedImage.status()).toBe(200);

    const revisionsResponse = await page.request.get(
      `/api/revisions?entityType=Post&entityId=${encodeURIComponent(articleId)}`,
    );
    expect(revisionsResponse.status()).toBe(200);
    const revisions = (await revisionsResponse.json()).revisions as {
      id: string;
      version: number;
      snapshot: { translation?: { title?: string } };
    }[];
    expect(revisions.length).toBeGreaterThanOrEqual(3);
    expect(revisions[0].version).toBeGreaterThan(revisions[1].version);
    expect(
      revisions.some((revision) => revision.snapshot.translation?.title?.includes(suffix)),
    ).toBe(true);
    const restoreRevision = revisions.find(
      (revision) => revision.snapshot.translation?.title === `Artikel fase 5 ${suffix}`,
    );
    expect(restoreRevision).toBeTruthy();
    const restoredResponse = await page.request.post("/api/revisions", {
      data: { entityType: "Post", entityId: articleId, revisionId: restoreRevision!.id },
    });
    expect(restoredResponse.status()).toBe(200);
    const restoredArticle = await db.post.findUniqueOrThrow({
      where: { id: articleId },
      include: { translations: true },
    });
    expect(restoredArticle.translations.find(({ locale }) => locale === "id")?.title).toBe(
      `Artikel fase 5 ${suffix}`,
    );
    expect(
      await db.contentRevision.count({ where: { entityType: "Post", entityId: articleId } }),
    ).toBeGreaterThan(revisions.length);
    const reapplyCurrentContent = await page.request.patch(`/api/articles/${articleId}`, {
      data: {
        locale: "id",
        title: `Artikel diperbarui ${suffix}`,
        excerpt: "Ringkasan diperbarui.",
        html: "<h2>Heading tersimpan</h2><p>Konten dipulihkan lalu diedit kembali.</p>",
        categoryIds: [categoryId],
        tagIds: [tagId],
      },
    });
    expect(reapplyCurrentContent.status()).toBe(200);

    const preview = await page.request.get(`/preview/articles/${articleId}`);
    expect(preview.status()).toBe(200);
    expect(await preview.text()).toContain(`Artikel diperbarui ${suffix}`);

    const publish = await page.request.patch(`/api/articles/${articleId}`, {
      data: { status: "PUBLISHED" },
    });
    expect(publish.status()).toBe(200);
    const publishedAt = (await db.post.findUniqueOrThrow({ where: { id: articleId } })).publishedAt;
    expect(publishedAt).toBeTruthy();
    expect(
      await db.auditLog.count({
        where: { entityType: "Post", entityId: articleId, action: "PUBLISH" },
      }),
    ).toBeGreaterThan(0);
    const publicArticle = await request.get(`${webBaseUrl}/articles/${articleSlug}`);
    expect(publicArticle.status()).toBe(200);
    const categoryListing = await request.get(
      `${webBaseUrl}/articles?category=${updatedCategorySlug}`,
    );
    expect(categoryListing.status()).toBe(200);
    expect(await categoryListing.text()).toContain(`Artikel diperbarui ${suffix}`);
    const tagListing = await request.get(`${webBaseUrl}/articles?tag=${updatedTagSlug}`);
    expect(tagListing.status()).toBe(200);
    expect(await tagListing.text()).toContain(`Artikel diperbarui ${suffix}`);

    const unpublish = await page.request.patch(`/api/articles/${articleId}`, {
      data: { status: "DRAFT" },
    });
    expect(unpublish.status()).toBe(200);
    const unpublishedPost = await db.post.findUniqueOrThrow({
      where: { id: articleId },
      include: { translations: true },
    });
    expect(unpublishedPost.publishedAt).toBeNull();
    expect(unpublishedPost.translations.find(({ locale }) => locale === "id")?.isPublished).toBe(
      false,
    );
    const unpublishedPublic = await request.get(`${webBaseUrl}/articles/${articleSlug}`);
    const unpublishedHtml = await unpublishedPublic.text();
    expect(unpublishedHtml).not.toContain(`Artikel diperbarui ${suffix}`);
    expect(unpublishedHtml).toMatch(/noindex|tidak ditemukan/i);

    await page.goto("/articles");
    await page.getByRole("button", { name: "Artikel baru" }).click();
    const articleForm = page.locator("form.article-editor");
    await articleForm.locator('input[name="title"]').fill(`Artikel CMS ${suffix}`);
    await articleForm.locator('input[name="slug"]').fill(`cms-article-${suffix}`);
    await articleForm.locator(".rich-content").fill("Konten disimpan melalui editor CMS.");
    await articleForm.locator('select[name="featuredImageId"]').selectOption(featuredMediaId!);
    await articleForm.locator(`input[name="categoryIds"][value="${categoryId}"]`).check();
    await articleForm.locator(`input[name="tagIds"][value="${tagId}"]`).check();
    const cmsCreateResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/articles") && response.request().method() === "POST",
    );
    await articleForm.getByRole("button", { name: "Buat draft" }).click();
    const cmsCreate = await cmsCreateResponse;
    expect(cmsCreate.status()).toBe(201);
    const cmsCreatedArticle = (await cmsCreate.json()).article;
    createdArticleIds.push(cmsCreatedArticle.id as string);
    expect(cmsCreatedArticle.featuredImage.id).toBe(featuredMediaId);
    expect(cmsCreatedArticle.categories[0].category.id).toBe(categoryId);
    expect(cmsCreatedArticle.tags[0].tag.id).toBe(tagId);

    const roles = await page.request.get("/api/roles");
    expect(roles.status()).toBe(200);
    const editorRole = ((await roles.json()).roles as { id: string; name: string }[]).find(
      ({ name }) => name === "EDITOR",
    );
    expect(editorRole).toBeTruthy();
    const createEditor = await page.request.post("/api/users", {
      data: {
        name: `Editor fase 5 ${suffix}`,
        email: editorEmail,
        password: editorPassword,
        roleIds: [editorRole!.id],
      },
    });
    expect(createEditor.status()).toBe(201);
    editorId = (await createEditor.json()).user.id as string;
    editorContext = await browser.newContext({
      baseURL: process.env.CMS_BASE_URL ?? "http://localhost:3001",
    });
    const editorPage = await editorContext.newPage();
    await signIn(editorPage, editorEmail, editorPassword);
    expect((await editorPage.request.get("/api/articles")).status()).toBe(200);
    expect((await editorPage.request.get("/api/taxonomy/categories")).status()).toBe(200);
    expect((await editorPage.request.get("/api/taxonomy/tags")).status()).toBe(200);
    const editorMediaUpload = await editorPage.request.post("/api/media", {
      multipart: {
        file: { name: `editor-${suffix}.png`, mimeType: "image/png", buffer: validPng },
        altText: "Gambar oleh Editor",
      },
    });
    expect(editorMediaUpload.status()).toBe(201);
    createdMediaIds.push((await editorMediaUpload.json()).media.id as string);
    const editorCategory = await editorPage.request.post("/api/taxonomy/categories", {
      data: { name: `Editor category ${suffix}`, slug: `editor-category-${suffix}` },
    });
    expect(editorCategory.status()).toBe(201);
    editorCategoryIds.push((await editorCategory.json()).item.id as string);
    const editorTag = await editorPage.request.post("/api/taxonomy/tags", {
      data: { name: `Editor tag ${suffix}`, slug: `editor-tag-${suffix}` },
    });
    expect(editorTag.status()).toBe(201);
    editorTagIds.push((await editorTag.json()).item.id as string);
    const editorArticle = await editorPage.request.post("/api/articles", {
      data: {
        locale: "id",
        title: `Artikel editor ${suffix}`,
        slug: `editor-article-${suffix}`,
        categoryIds: editorCategoryIds,
        tagIds: editorTagIds,
        html: "<p>Dibuat oleh Editor.</p>",
      },
    });
    expect(editorArticle.status()).toBe(201);
    editorArticleIds.push((await editorArticle.json()).article.id as string);
    const editorRevisionsResponse = await editorPage.request.get(
      `/api/revisions?entityType=Post&entityId=${encodeURIComponent(editorArticleIds[0])}`,
    );
    expect(editorRevisionsResponse.status()).toBe(200);
    const editorRevisions = (await editorRevisionsResponse.json()).revisions as {
      id: string;
      version: number;
    }[];
    expect(editorRevisions.length).toBeGreaterThan(0);
    const editorRestore = await editorPage.request.post("/api/revisions", {
      data: {
        entityType: "Post",
        entityId: editorArticleIds[0],
        revisionId: editorRevisions[0].id,
      },
    });
    expect(editorRestore.status()).toBe(200);
    await editorPage.goto("/articles");
    await expect(editorPage.getByRole("heading", { name: "Artikel", exact: true })).toBeVisible();

    await page.request.patch(`/api/articles/${articleId}`, {
      data: { categoryIds: [], tagIds: [], relatedIds: [] },
    });
    const clearCmsArticleTaxonomy = await page.request.patch(
      `/api/articles/${cmsCreatedArticle.id}`,
      { data: { categoryIds: [], tagIds: [] } },
    );
    expect(clearCmsArticleTaxonomy.status()).toBe(200);
    const deleteCmsArticle = await page.request.delete(`/api/articles/${cmsCreatedArticle.id}`);
    expect(deleteCmsArticle.status()).toBe(200);
    const deleteSecond = await page.request.delete(`/api/articles/${secondArticleId}`);
    expect(deleteSecond.status()).toBe(200);
    secondArticleId = undefined;
    const deleteFirst = await page.request.delete(`/api/articles/${articleId}`);
    expect(deleteFirst.status()).toBe(200);
    expect(
      await db.contentRevision.count({ where: { entityType: "Post", entityId: articleId } }),
    ).toBe(0);
    articleId = undefined;
    expect(
      (
        await page.request.delete(`/api/taxonomy/categories?id=${encodeURIComponent(categoryId)}`)
      ).status(),
    ).toBe(200);
    categoryId = undefined;
    expect(
      (await page.request.delete(`/api/taxonomy/tags?id=${encodeURIComponent(tagId)}`)).status(),
    ).toBe(200);
    tagId = undefined;
    const mediaStillReferencedPage = await page.request.post("/api/pages", {
      data: {
        key: `phase5-media-reference-${suffix}`,
        title: "Media reference page",
        slug: `phase5-media-reference-${suffix}`,
        locale: "id",
        sections: [
          { type: "hero", data: { heading: "Fixture media ref", image: uploadedMedia.url } },
        ],
      },
    });
    expect(mediaStillReferencedPage.status()).toBe(201);
    mediaReferencePageId = (await mediaStillReferencedPage.json()).page.id as string;
    const pageMediaDelete = await page.request.delete(`/api/media/${featuredMediaId}`);
    expect(pageMediaDelete.status()).toBe(409);
    const deleteFolderWhileUsed = await page.request.delete(
      `/api/media/folders?id=${mediaFolderId}`,
    );
    expect(deleteFolderWhileUsed.status()).toBe(409);
    const removePageReference = await page.request.delete(`/api/pages/${mediaReferencePageId}`);
    expect(removePageReference.status()).toBe(200);
    mediaReferencePageId = undefined;
    const mediaDeleteWithoutStorage = await page.request.delete(`/api/media/${featuredMediaId}`);
    expect(mediaDeleteWithoutStorage.status()).toBe(200);
    mediaObjectRemovedByApi.add(featuredMediaId!);
    expect(
      (await db.media.findUniqueOrThrow({ where: { id: featuredMediaId } })).deletedAt,
    ).toBeTruthy();
    expect([400, 404]).toContain((await page.request.get(uploadedMedia.url)).status());
    const pdfDelete = await page.request.delete(`/api/media/${uploadedPdfId}`);
    expect(pdfDelete.status()).toBe(200);
    mediaObjectRemovedByApi.add(uploadedPdfId!);
    expect(
      (await db.media.findUniqueOrThrow({ where: { id: uploadedPdfId } })).deletedAt,
    ).toBeTruthy();
    const deletePrivateMedia = await page.request.delete(`/api/media/${uploadedPrivateMediaId}`);
    expect(deletePrivateMedia.status()).toBe(200);
    mediaObjectRemovedByApi.add(uploadedPrivateMediaId!);
    expect(
      (await db.media.findUniqueOrThrow({ where: { id: uploadedPrivateMediaId } })).deletedAt,
    ).toBeTruthy();
    featuredMediaId = undefined;
    uploadedPdfId = undefined;
    uploadedPrivateMediaId = undefined;
    const deleteEmptyFolder = await page.request.delete(`/api/media/folders?id=${mediaFolderId}`);
    expect(deleteEmptyFolder.status()).toBe(200);
    mediaFolderId = undefined;
  } finally {
    await editorContext?.close();
    const allArticleIds = [...createdArticleIds, ...editorArticleIds];
    if (allArticleIds.length) {
      await db.auditLog.deleteMany({
        where: { entityType: "Post", entityId: { in: allArticleIds } },
      });
      await db.contentRevision.deleteMany({
        where: { entityType: "Post", entityId: { in: allArticleIds } },
      });
      await db.post.deleteMany({ where: { id: { in: allArticleIds } } });
    }
    const allCategoryIds = [...createdCategoryIds, ...editorCategoryIds];
    if (allCategoryIds.length) {
      await db.auditLog.deleteMany({
        where: { entityType: "Category", entityId: { in: allCategoryIds } },
      });
      await db.postCategory.deleteMany({ where: { categoryId: { in: allCategoryIds } } });
      await db.category.deleteMany({ where: { id: { in: allCategoryIds } } });
    }
    const allTagIds = [...createdTagIds, ...editorTagIds];
    if (allTagIds.length) {
      await db.auditLog.deleteMany({
        where: { entityType: "Tag", entityId: { in: allTagIds } },
      });
      await db.postTag.deleteMany({ where: { tagId: { in: allTagIds } } });
      await db.tag.deleteMany({ where: { id: { in: allTagIds } } });
    }
    if (mediaReferencePageId) {
      await db.auditLog.deleteMany({
        where: { entityType: "Page", entityId: mediaReferencePageId },
      });
      await db.contentRevision.deleteMany({
        where: { entityType: "Page", entityId: mediaReferencePageId },
      });
      await db.page.deleteMany({ where: { id: mediaReferencePageId } });
    }
    if (createdMediaIds.length) {
      const testMedia = await db.media.findMany({
        where: { id: { in: createdMediaIds } },
        select: { id: true, bucket: true, storageKey: true },
      });
      const storage = getSupabaseAdmin();
      for (const item of testMedia) {
        if (mediaObjectRemovedByApi.has(item.id)) continue;
        const removal = await storage.storage.from(item.bucket).remove([item.storageKey]);
        if (removal.error) console.error(`Failed to remove E2E storage object ${item.storageKey}.`);
      }
      await db.auditLog.deleteMany({
        where: { entityType: "Media", entityId: { in: createdMediaIds } },
      });
      await db.media.deleteMany({ where: { id: { in: createdMediaIds } } });
    }
    if (mediaFolderId) {
      await db.auditLog.deleteMany({
        where: { entityType: "MediaFolder", entityId: mediaFolderId },
      });
      await db.mediaFolder.deleteMany({ where: { id: mediaFolderId } });
    }
    if (articleId || secondArticleId) {
      const remainingIds = [articleId, secondArticleId].filter((id): id is string => Boolean(id));
      await db.auditLog.deleteMany({
        where: { entityType: "Post", entityId: { in: remainingIds } },
      });
      await db.contentRevision.deleteMany({
        where: { entityType: "Post", entityId: { in: remainingIds } },
      });
      await db.post.deleteMany({ where: { id: { in: remainingIds } } });
    }
    if (categoryId) await db.category.deleteMany({ where: { id: categoryId } });
    if (tagId) await db.tag.deleteMany({ where: { id: tagId } });
    if (editorId) {
      await db.auditLog.deleteMany({
        where: {
          OR: [{ userId: editorId }, { entityType: "User", entityId: editorId }],
        },
      });
      await db.contentRevision.updateMany({
        where: { authorId: editorId },
        data: { authorId: null },
      });
      await db.user.deleteMany({ where: { id: editorId } });
    }
  }
});
