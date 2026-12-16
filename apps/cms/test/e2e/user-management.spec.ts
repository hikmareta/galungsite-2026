import { expect, test } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { db } from "@galung/database";

test("Admin and Editor account, user, and permission flows", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  expect(email).toBeTruthy();
  expect(password).toBeTruthy();

  const suffix = randomBytes(8).toString("hex");
  const testEmail = `phase3-ui-${suffix}@example.invalid`;
  const initialPassword = `${randomBytes(18).toString("base64url")}Aa1!`;
  const replacementPassword = `${randomBytes(18).toString("base64url")}Bb2!`;
  let testUserId: string | undefined;
  try {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password!);
    const loginResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/auth/login") && response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Masuk" }).click();
    expect((await loginResponse).status()).toBe(200);
    await expect(page).toHaveURL("/dashboard");
    await page.goto("/users");
    await page.getByRole("button", { name: /Tambah pengguna/ }).click();
    await page.getByPlaceholder("Nama lengkap").fill("Phase 3 UI Test");
    await page.getByPlaceholder("Email").fill(testEmail);
    await page.getByPlaceholder("Password minimal 12 karakter").fill(initialPassword);
    await page.locator("form.user-form select").first().selectOption({ label: "EDITOR" });
    const creationResponse = page.waitForResponse(
      (response) => response.url().endsWith("/api/users") && response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Simpan pengguna" }).click();
    const created = await creationResponse;
    expect(created.status()).toBe(201);
    await expect(page.getByRole("heading", { name: "Semua pengguna" })).toBeVisible();
    const usersResponse = await page.request.get("/api/users");
    const usersData = (await usersResponse.json()) as { users: { id: string; email: string }[] };
    testUserId = usersData.users.find((user) => user.email === testEmail)?.id;
    expect(testUserId).toBeTruthy();

    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(
      dimensions.content,
      `users page horizontal overflow: ${JSON.stringify(dimensions)}`,
    ).toBeLessThanOrEqual(dimensions.viewport);
    const row = page.getByTestId(`user-row-${testUserId}`);
    await expect(row).toBeVisible();

    await row.getByRole("button", { name: "Edit" }).click();
    await page.locator("form.user-form input[name='name']").last().fill("Phase 3 UI Test Edited");
    await page.getByRole("button", { name: "Simpan perubahan" }).click();
    await expect(page.getByText("Phase 3 UI Test Edited")).toBeVisible();

    page.once("dialog", (dialog) => dialog.accept());
    await row.getByRole("button", { name: "Nonaktifkan" }).click();
    await expect(row.getByText("Nonaktif", { exact: true })).toBeVisible();
    page.once("dialog", (dialog) => dialog.accept());
    await row.getByRole("button", { name: "Aktifkan" }).click();
    await expect(row.locator(".status-active")).toHaveText("Aktif");

    const editorPage = await browser.newPage();
    await editorPage.goto("/login");
    await editorPage.getByLabel("Email").fill(testEmail);
    await editorPage.getByLabel("Password").fill(initialPassword);
    await editorPage.getByRole("button", { name: "Masuk" }).click();
    await expect(editorPage).toHaveURL("/dashboard");
    await expect(
      editorPage
        .getByRole("navigation", { name: "Navigasi utama" })
        .getByRole("link", { name: "Users" }),
    ).toHaveCount(0);
    await expect(
      editorPage
        .getByRole("navigation", { name: "Navigasi utama" })
        .getByRole("link", { name: "Roles" }),
    ).toHaveCount(0);

    const deniedUsers = await editorPage.request.get("/api/users");
    expect(deniedUsers.status()).toBe(403);
    const deniedRoles = await editorPage.request.get("/api/roles");
    expect(deniedRoles.status()).toBe(403);
    await editorPage.goto("/users");
    await expect(editorPage).toHaveURL("/dashboard");
    await editorPage.goto("/roles");
    await expect(editorPage).toHaveURL("/dashboard");

    await editorPage.goto("/account");
    await editorPage.getByLabel("Nama").fill("Phase 3 Editor Profile");
    await editorPage.getByLabel("Password saat ini").fill("wrong-current-password");
    await editorPage.getByLabel("Password baru").fill(replacementPassword);
    await editorPage.getByRole("button", { name: "Simpan perubahan" }).click();
    await expect(editorPage.getByRole("status")).toContainText("Password saat ini salah.");
    await editorPage.getByLabel("Password saat ini").fill("");
    await editorPage.getByLabel("Password baru").fill("");
    await editorPage.getByRole("button", { name: "Simpan perubahan" }).click();
    await expect(editorPage.getByRole("status")).toContainText("Profil berhasil diperbarui.");
    await editorPage.getByLabel("Password saat ini").fill(initialPassword);
    await editorPage.getByLabel("Password baru").fill(replacementPassword);
    await editorPage.getByRole("button", { name: "Simpan perubahan" }).click();
    await expect(editorPage.getByRole("status")).toContainText("Profil berhasil diperbarui.");
    await editorPage.locator(".top-actions button").click();
    await expect(editorPage).toHaveURL(/\/login$/);
    await editorPage.getByLabel("Email").fill(testEmail);
    await editorPage.getByLabel("Password").fill(replacementPassword);
    await editorPage.getByRole("button", { name: "Masuk" }).click();
    await expect(editorPage).toHaveURL("/dashboard");
  } finally {
    const testUsers = await db.user.findMany({
      where: { email: { startsWith: `phase3-ui-${suffix}@example.invalid` } },
      select: { id: true },
    });
    for (const user of testUsers) {
      await db.auditLog.deleteMany({ where: { entityType: "User", entityId: user.id } });
      await db.user.delete({ where: { id: user.id } });
    }
    await db.$disconnect();
  }
});
