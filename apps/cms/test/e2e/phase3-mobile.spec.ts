import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

test("Admin mobile dashboard layout and navigation", async ({ page }) => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  expect(email, "ADMIN_EMAIL must be set in the test environment").toBeTruthy();
  expect(password, "ADMIN_PASSWORD must be set in the test environment").toBeTruthy();

  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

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
  await expect(page.getByRole("heading", { name: /Selamat datang/ })).toBeVisible();
  await expect(page.getByText("Belum ada artikel.")).toBeVisible();

  const overflow = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(overflow.content, `horizontal overflow: ${JSON.stringify(overflow)}`).toBeLessThanOrEqual(
    overflow.viewport,
  );
  await page.screenshot({
    path: resolve(process.cwd(), "../../docs/evidence/cms-dashboard-mobile-admin.png"),
    fullPage: true,
  });

  await page.getByRole("button", { name: "Buka menu" }).click();
  await expect(
    page.getByRole("navigation", { name: "Navigasi utama" }).getByRole("link", { name: "Pages" }),
  ).toBeVisible();
  await page.screenshot({
    path: resolve(process.cwd(), "../../docs/evidence/cms-sidebar-mobile-admin.png"),
    fullPage: true,
  });
  await page
    .getByRole("navigation", { name: "Navigasi utama" })
    .getByRole("link", { name: "Pages" })
    .click();
  await expect(page).toHaveURL("/pages");
  await expect(page.getByRole("heading", { name: "Pages" })).toBeVisible();
  await expect(page.getByText("Belum ada halaman.")).toBeVisible();
  await expect(page.locator("#cms-navigation")).not.toHaveClass(/sidebar-open/);
  await page.locator(".top-actions a").click();
  await expect(page).toHaveURL("/account");
  await expect(page.getByRole("heading", { name: "Pengaturan akun" })).toBeVisible();
  await page.locator(".top-actions button").click();
  await expect(page).toHaveURL(/\/login$/);
  expect(pageErrors).toEqual([]);
});
