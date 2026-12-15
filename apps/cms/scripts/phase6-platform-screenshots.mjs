import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const webUrl = process.env.PHASE6_WEB_URL ?? "http://localhost:3000";
const cmsUrl = process.env.PHASE6_CMS_URL ?? "http://localhost:3001";
const email = process.env.PHASE6_ADMIN_EMAIL;
const password = process.env.PHASE6_ADMIN_PASSWORD;
if (!email || !password)
  throw new Error("Set PHASE6_ADMIN_EMAIL and PHASE6_ADMIN_PASSWORD for local E2E screenshots.");

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const cmsPage = await context.newPage();

try {
  await cmsPage.goto(`${cmsUrl}/login`, { waitUntil: "networkidle" });
  await cmsPage.getByLabel("Email").fill(email);
  await cmsPage.getByLabel("Password").fill(password);
  await cmsPage.getByRole("button", { name: "Masuk" }).click();
  await cmsPage.waitForURL(`${cmsUrl}/dashboard`);
  for (const [route, name] of [
    ["/dashboard?range=7d", "phase-6-cms-dashboard-e2e.png"],
    ["/products", "phase-6-cms-products-e2e.png"],
    ["/portfolio", "phase-6-cms-portfolio-e2e.png"],
    ["/downloads", "phase-6-cms-downloads-e2e.png"],
    ["/contacts", "phase-6-cms-contacts-e2e.png"],
  ]) {
    const response = await cmsPage.goto(`${cmsUrl}${route}`, { waitUntil: "networkidle" });
    assert.equal(response?.status(), 200);
    await cmsPage.screenshot({ path: `../../docs/evidence/${name}`, fullPage: true });
  }

  for (const [route, name] of [
    ["/id/products/produk-e2e-angklung", "phase-6-web-product-e2e.png"],
    ["/en/products/e2e-angklung-product", "phase-6-web-product-en-e2e.png"],
    ["/id/portfolio/project-e2e-angklung", "phase-6-web-portfolio-e2e.png"],
    ["/en/portfolio/e2e-angklung-project", "phase-6-web-portfolio-en-e2e.png"],
    ["/id/download?platform=windows", "phase-6-web-download-e2e.png"],
    ["/id/articles?q=E2E%20Pencarian", "phase-6-web-news-search-e2e.png"],
    ["/id/contact", "phase-6-web-contact-e2e.png"],
  ]) {
    const publicPage = await context.newPage({ viewport: { width: 1440, height: 900 } });
    const response = await publicPage.goto(`${webUrl}${route}`, { waitUntil: "networkidle" });
    assert.equal(response?.status(), 200);
    await publicPage.evaluate(async () => {
      await Promise.all(
        Array.from(document.images).map((image) => image.decode().catch(() => undefined)),
      );
    });
    await publicPage.screenshot({ path: `../../docs/evidence/${name}`, fullPage: true });
    await publicPage.close();
  }

  console.log(
    "PASS local database-backed CMS and public product, portfolio, download, news, and contact screenshots",
  );
} finally {
  await browser.close();
}
