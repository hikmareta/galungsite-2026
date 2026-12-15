import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { db } from "@galung/database";

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const webBaseUrl = process.env.WEB_BASE_URL ?? "http://localhost:3000";

async function signIn(page: import("@playwright/test").Page, email: string, password: string) {
  const response = await page.request.post("/api/auth/login", {
    data: { email, password },
  });
  expect(response.status()).toBe(200);
  await page.goto("/dashboard");
}

test("draft preview, publication audit, navigation validation, and Admin/Editor permissions", async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(120_000);
  expect(adminEmail).toBeTruthy();
  expect(adminPassword).toBeTruthy();

  const suffix = randomUUID().slice(0, 8);
  const pageKey = `phase4-workflow-${suffix}`;
  const slug = `phase4-preview-${suffix}`;
  const editorEmail = `phase4-editor-${suffix}@example.invalid`;
  const editorPassword = `Temp-Phase4-Editor-${suffix}-2026!`;
  const menuKey = "main";
  const editorMenuKey = `editor-${suffix}`;
  let targetPageId: string | undefined;
  let editorPageId: string | undefined;
  let editorUserId: string | undefined;
  const menuKeys = [menuKey, editorMenuKey];

  try {
    await signIn(page, adminEmail!, adminPassword!);
    await page.goto("/pages");
    const pageResponse = await page.request.post("/api/pages", {
      data: {
        key: pageKey,
        title: "Draft preview awal",
        slug,
        locale: "id",
        sections: [{ type: "hero", data: { heading: "Draft versi pertama" } }],
      },
    });
    expect(pageResponse.status()).toBe(201);
    targetPageId = ((await pageResponse.json()) as { page: { id: string } }).page.id;

    await page.goto(`/preview/${targetPageId}?locale=id`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Draft versi pertama" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    const editDraft = await page.request.patch(`/api/pages/${targetPageId}`, {
      data: {
        locale: "id",
        title: "Draft preview terbaru",
        slug,
        sections: [{ type: "hero", data: { heading: "Draft versi terbaru" } }],
      },
    });
    expect(editDraft.status()).toBe(200);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Draft versi terbaru" })).toBeVisible();

    const anonymousContext = await browser.newContext({
      baseURL: process.env.CMS_BASE_URL ?? "http://localhost:3001",
    });
    const anonymous = await anonymousContext.newPage();
    await anonymous.goto(`/preview/${targetPageId}?locale=id`);
    await expect(anonymous).toHaveURL(/\/login$/);
    await anonymousContext.close();

    await page.goto("/pages");
    const targetRow = page.locator(".page-list-row").filter({ hasText: slug });
    const publishResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith(`/api/pages/${targetPageId}`) &&
        response.request().method() === "PATCH",
    );
    await targetRow.getByLabel("Status").selectOption("PUBLISHED");
    expect((await publishResponse).status()).toBe(200);
    const publishedAt = (await db.page.findUniqueOrThrow({ where: { id: targetPageId } }))
      .publishedAt;
    expect(publishedAt).toBeTruthy();
    expect(
      await db.auditLog.count({
        where: { entityType: "Page", entityId: targetPageId, action: "PUBLISH" },
      }),
    ).toBeGreaterThan(0);
    expect((await request.get(`${webBaseUrl}/id/${slug}`)).status()).toBe(200);

    const menuResponse = await page.request.post("/api/navigation", {
      data: {
        key: menuKey,
        name: "Menu uji utama",
        locale: "id",
        items: [
          {
            clientId: "child",
            label: "Submenu eksternal",
            href: "https://example.org",
            parentClientId: "parent",
          },
          {
            clientId: "parent",
            label: "Halaman Galung",
            href: `/id/${slug}`,
            parentClientId: null,
          },
        ],
      },
    });
    expect(menuResponse.status()).toBe(201);
    const menu = (
      (await menuResponse.json()) as {
        menu: {
          id: string;
          items: { id: string; locale: string; label: string; parentId: string | null }[];
        };
      }
    ).menu;
    expect(menu.items).toHaveLength(2);
    const parent = menu.items.find((item) => item.label === "Halaman Galung")!;
    const child = menu.items.find((item) => item.label === "Submenu eksternal")!;
    expect(child.parentId).toBe(parent.id);
    expect(child.locale).toBe("id");

    const invalidTarget = await page.request.patch(`/api/navigation/${child.id}`, {
      data: { href: "/id/tidak-ada" },
    });
    expect(invalidTarget.status()).toBe(400);
    const unsafeHref = await page.request.patch(`/api/navigation/${child.id}`, {
      data: { href: "javascript:alert(1)" },
    });
    expect(unsafeHref.status()).toBe(400);
    const cycle = await page.request.patch(`/api/navigation/${parent.id}`, {
      data: { parentId: child.id },
    });
    expect(cycle.status()).toBe(400);

    const englishItems = await page.request.patch("/api/navigation", {
      data: {
        id: menu.id,
        locale: "en",
        items: [{ clientId: "english-root", label: "English root", href: "https://example.org" }],
      },
    });
    expect(englishItems.status()).toBe(200);
    const menuAfterEnglish = (
      (await englishItems.json()) as { menu: { items: { id: string; locale: string }[] } }
    ).menu;
    const englishRoot = menuAfterEnglish.items.find((item) => item.locale === "en")!;
    const crossLocaleParent = await page.request.patch(`/api/navigation/${child.id}`, {
      data: { parentId: englishRoot.id },
    });
    expect(crossLocaleParent.status()).toBe(400);

    const renderedPage = await request.get(`${webBaseUrl}/id/${slug}`);
    const renderedHtml = await renderedPage.text();
    expect(renderedHtml).toContain("Halaman Galung");
    expect(renderedHtml).toContain("Submenu eksternal");

    const rolesResponse = await page.request.get("/api/roles");
    expect(rolesResponse.status()).toBe(200);
    const rolePayload = (await rolesResponse.json()) as { roles: { id: string; name: string }[] };
    const editorRole = rolePayload.roles.find((role) => role.name === "EDITOR");
    expect(editorRole).toBeTruthy();
    const createdEditor = await page.request.post("/api/users", {
      data: {
        name: "Editor Fase 4",
        email: editorEmail,
        password: editorPassword,
        roleIds: [editorRole!.id],
      },
    });
    expect(createdEditor.status()).toBe(201);
    editorUserId = ((await createdEditor.json()) as { user: { id: string } }).user.id;

    const editorContext = await browser.newContext({
      baseURL: process.env.CMS_BASE_URL ?? "http://localhost:3001",
    });
    const editorPage = await editorContext.newPage();
    await signIn(editorPage, editorEmail, editorPassword);
    await editorPage.goto("/pages");
    await expect(editorPage.getByRole("heading", { name: "Pages" })).toBeVisible();
    await editorPage.goto("/navigation");
    await expect(editorPage.getByRole("heading", { name: "Navigation" })).toBeVisible();
    await expect((await editorPage.request.get("/api/navigation")).status()).toBe(200);
    await expect((await editorPage.request.get("/api/users")).status()).toBe(403);
    await editorPage.goto(`/preview/${targetPageId}?locale=id`, { waitUntil: "domcontentloaded" });
    await expect(editorPage.getByRole("heading", { name: "Draft versi terbaru" })).toBeVisible();

    const editorPageResponse = await editorPage.request.post("/api/pages", {
      data: {
        key: `editor-page-${suffix}`,
        title: "Halaman dari Editor",
        slug: `editor-page-${suffix}`,
        locale: "id",
      },
    });
    expect(editorPageResponse.status()).toBe(201);
    editorPageId = ((await editorPageResponse.json()) as { page: { id: string } }).page.id;
    const editorMenu = await editorPage.request.post("/api/navigation", {
      data: { key: editorMenuKey, name: "Menu Editor", locale: "id", items: [] },
    });
    expect(editorMenu.status()).toBe(201);
    await editorContext.close();

    await page.goto("/pages");
    const unpublishResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith(`/api/pages/${targetPageId}`) &&
        response.request().method() === "PATCH",
    );
    await page
      .locator(".page-list-row")
      .filter({ hasText: slug })
      .getByLabel("Status")
      .selectOption("DRAFT");
    expect((await unpublishResponse).status()).toBe(200);
    expect(
      (await db.page.findUniqueOrThrow({ where: { id: targetPageId } })).publishedAt?.getTime(),
    ).toBe(publishedAt?.getTime());
    expect(
      await db.auditLog.count({
        where: { entityType: "Page", entityId: targetPageId, action: "UPDATE" },
      }),
    ).toBeGreaterThan(0);
    const unpublishedPublic = await request.get(`${webBaseUrl}/id/${slug}`);
    const unpublishedHtml = await unpublishedPublic.text();
    expect(unpublishedHtml).not.toContain("Draft versi terbaru");
    expect(unpublishedHtml).toMatch(/noindex|tidak ditemukan/i);
  } finally {
    if (editorUserId) {
      await db.auditLog.deleteMany({ where: { entityType: "User", entityId: editorUserId } });
      await db.user.deleteMany({ where: { id: editorUserId } });
    }
    for (const id of [targetPageId, editorPageId]) {
      if (!id) continue;
      await db.auditLog.deleteMany({ where: { entityType: "Page", entityId: id } });
      await db.contentRevision.deleteMany({ where: { entityType: "Page", entityId: id } });
      await db.page.deleteMany({ where: { id } });
    }
    const menus = await db.menu.findMany({
      where: { key: { in: menuKeys } },
      select: { id: true },
    });
    for (const menu of menus) {
      await db.auditLog.deleteMany({ where: { entityType: "Menu", entityId: menu.id } });
      await db.menu.delete({ where: { id: menu.id } });
    }
  }
});
