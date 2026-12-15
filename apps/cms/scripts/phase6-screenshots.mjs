import { chromium } from "@playwright/test";

const browser = await chromium.launch({ headless: true });
const webUrl = process.env.PHASE6_WEB_URL ?? "http://localhost:3000";
const cmsUrl = process.env.PHASE6_CMS_URL ?? "http://localhost:3001";
const cases = [
  ["web", webUrl, 1440, 900],
  ["web-laptop", webUrl, 1366, 768],
  ["web-tablet", webUrl, 768, 1024],
  ["web-mobile", webUrl, 390, 844],
  ["web-design-review", `${webUrl}/design-review`, 1440, 900],
  ["web-design-review-mobile", `${webUrl}/design-review`, 390, 844],
  ["web-products-empty", `${webUrl}/id/products`, 1440, 900],
  ["web-products-empty-mobile", `${webUrl}/id/products`, 390, 844],
  ["web-portfolio-empty", `${webUrl}/id/portfolio`, 1440, 900],
  ["web-portfolio-empty-mobile", `${webUrl}/id/portfolio`, 390, 844],
  ["web-download-empty", `${webUrl}/id/download`, 1440, 900],
  ["web-download-empty-mobile", `${webUrl}/id/download`, 390, 844],
  ["web-contact", `${webUrl}/id/contact`, 1440, 900],
  ["web-contact-mobile", `${webUrl}/id/contact`, 390, 844],
  ["cms-login", `${cmsUrl}/login`, 1440, 900],
  ["cms-login-mobile", `${cmsUrl}/login`, 390, 844],
  ["cms-dashboard", `${cmsUrl}/design-review?screen=dashboard`, 1440, 900],
  ["cms-dashboard-mobile", `${cmsUrl}/design-review?screen=dashboard`, 390, 844],
  ["cms-page-editor", `${cmsUrl}/design-review?screen=page-editor`, 1440, 900],
  ["cms-page-editor-mobile", `${cmsUrl}/design-review?screen=page-editor`, 390, 844],
  ["cms-media-library", `${cmsUrl}/design-review?screen=media`, 1440, 900],
  ["cms-media-library-mobile", `${cmsUrl}/design-review?screen=media`, 390, 844],
  ["cms-products", `${cmsUrl}/design-review?screen=products`, 1440, 900],
  ["cms-portfolio", `${cmsUrl}/design-review?screen=portfolio`, 1440, 900],
  ["cms-downloads", `${cmsUrl}/design-review?screen=downloads`, 1440, 900],
  ["cms-contacts", `${cmsUrl}/design-review?screen=contacts`, 1440, 900],
];

for (const [name, url, width, height] of cases) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    const images = Array.from(document.images);
    images.forEach((image) => {
      image.loading = "eager";
    });
    await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
    document.querySelectorAll("nextjs-portal").forEach((portal) => portal.remove());
  });
  await page.screenshot({ path: `../../docs/evidence/phase-6-${name}.png`, fullPage: true });
  if (name === "cms-page-editor") {
    await page.getByRole("tab", { name: "SEO" }).click();
    await page.screenshot({
      path: "../../docs/evidence/phase-6-cms-page-editor-seo.png",
      fullPage: true,
    });
    await page.getByRole("tab", { name: "Settings" }).click();
    await page.screenshot({
      path: "../../docs/evidence/phase-6-cms-page-editor-settings.png",
      fullPage: true,
    });
  }
  if (name === "cms-media-library") {
    await page.getByRole("button", { name: "Detail" }).first().click();
    await page.screenshot({
      path: "../../docs/evidence/phase-6-cms-media-detail.png",
      fullPage: true,
    });
  }
  if (name === "cms-products") {
    await page.getByRole("button", { name: "Tambah produk" }).click();
    await page.screenshot({
      path: "../../docs/evidence/phase-6-cms-product-editor.png",
      fullPage: true,
    });
  }
  if (name === "cms-portfolio") {
    await page.getByRole("button", { name: "Tambah project" }).click();
    await page.screenshot({
      path: "../../docs/evidence/phase-6-cms-portfolio-editor.png",
      fullPage: true,
    });
  }
  if (name === "cms-downloads") {
    await page.getByRole("button", { name: "Tambah rilis" }).click();
    await page.screenshot({
      path: "../../docs/evidence/phase-6-cms-download-editor.png",
      fullPage: true,
    });
  }
  await page.close();
}

await browser.close();
