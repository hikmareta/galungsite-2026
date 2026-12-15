import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ headless: true });
const checks = [];

try {
  const web = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await web.goto(`${process.env.PHASE6_WEB_URL ?? "http://localhost:3000"}/design-review`, {
    waitUntil: "networkidle",
  });
  const menu = web.getByRole("button", { name: "Buka navigasi" });
  await menu.click();
  await assert.equal(
    await web.getByRole("button", { name: "Tutup navigasi" }).getAttribute("aria-expanded"),
    "true",
  );
  await Promise.all([
    web.waitForURL("**#features"),
    web
      .getByRole("navigation", { name: "Navigasi utama" })
      .getByRole("link", { name: "Features" })
      .click(),
  ]);
  await assert.equal(new URL(web.url()).hash, "#features");
  await assert.equal(
    await web.getByRole("button", { name: "Buka navigasi" }).getAttribute("aria-expanded"),
    "false",
  );
  checks.push("mobile navigation opens, follows anchor links, and closes");

  const cms = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await cms.goto(
    `${process.env.PHASE6_CMS_URL ?? "http://localhost:3001"}/design-review?screen=page-editor`,
    { waitUntil: "networkidle" },
  );
  await cms.getByRole("tab", { name: "SEO" }).click();
  await assert.equal(
    await cms.getByRole("tab", { name: "SEO" }).getAttribute("aria-selected"),
    "true",
  );
  await cms.getByRole("tab", { name: "Settings" }).click();
  await assert.equal(await cms.getByRole("tabpanel", { name: "Settings" }).count(), 1);
  await cms.getByRole("tab", { name: "Sections" }).click();
  const sectionCount = await cms.locator(".section-card").count();
  await cms.getByRole("button", { name: "Tambah section" }).click();
  const sectionPicker = cms.getByRole("dialog", { name: "Pilih section" });
  await assert.equal(await sectionPicker.count(), 1);
  const sectionPickerClose = sectionPicker.getByRole("button", {
    name: "Tutup pilihan section",
  });
  await assert.equal(
    await sectionPickerClose.evaluate((element) => document.activeElement === element),
    true,
  );
  await cms.keyboard.press("Shift+Tab");
  await assert.equal(
    await sectionPicker
      .getByRole("button", { name: /Team Profile/ })
      .evaluate((element) => document.activeElement === element),
    true,
  );
  await cms.keyboard.press("Escape");
  await assert.equal(await sectionPicker.count(), 0);
  await cms.getByRole("button", { name: "Tambah section" }).click();
  const reopenedSectionPicker = cms.getByRole("dialog", { name: "Pilih section" });
  await reopenedSectionPicker.getByRole("button", { name: /Quote/ }).click();
  await assert.equal(await cms.locator(".section-card").count(), sectionCount + 1);
  await cms.getByRole("button", { name: "Duplikat Hero" }).click();
  await assert.equal(await cms.locator(".section-card").count(), sectionCount + 2);
  await cms.locator('.section-card button[aria-label="Sembunyikan Hero"]').first().click();
  await assert.equal(
    await cms
      .locator('.section-card button[aria-label="Tampilkan Hero"]')
      .first()
      .getAttribute("aria-pressed"),
    "false",
  );
  for (const width of [390, 768, 1440]) {
    await cms.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    const dimensions = await cms.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    assert.ok(
      dimensions.scrollWidth <= dimensions.width,
      `Page Editor overflows at ${width}px: ${JSON.stringify(dimensions)}`,
    );
  }
  await cms.setViewportSize({ width: 390, height: 844 });
  await cms.screenshot({
    path: "../../docs/evidence/phase-6-cms-page-editor-mobile-final.png",
    fullPage: true,
  });
  checks.push("page editor tabs, section picker, duplicate, and visibility controls");

  await cms.goto(
    `${process.env.PHASE6_CMS_URL ?? "http://localhost:3001"}/design-review?screen=media`,
    { waitUntil: "networkidle" },
  );
  await cms.route("**/api/media", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 350));
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        media: {
          id: "illustrative-upload-fixture",
          filename: "review-upload.png",
          originalFilename: "review-upload.png",
          url: "/images/galung-development-hero.webp",
          mimeType: "image/png",
          size: 1024,
          altText: null,
          caption: null,
          createdAt: new Date().toISOString(),
          bucket: "public-media",
          folderId: null,
        },
      }),
    });
  });
  await cms.getByRole("button", { name: "Upload media" }).click();
  const dialog = cms.getByRole("dialog", { name: "Upload media" });
  await assert.equal(await dialog.count(), 1);
  await dialog.getByLabel("File gambar atau PDF").setInputFiles({
    name: "review-upload.png",
    mimeType: "image/png",
    buffer: Buffer.from("illustrative-local-review-fixture"),
  });
  await dialog.getByRole("button", { name: "Unggah file" }).click();
  await assert.doesNotReject(dialog.getByRole("progressbar", { name: "Proses upload" }).waitFor());
  await cms.getByText("Media berhasil diunggah.").waitFor();
  await cms.unroute("**/api/media");
  await cms.keyboard.press("Escape");
  await assert.equal(await dialog.count(), 0);
  await cms.getByRole("checkbox", { name: "Pilih semua yang terlihat" }).check();
  const visibleMediaCount = await cms.locator(".media-card").count();
  await assert.equal(await cms.getByText(`${visibleMediaCount} dipilih`).count(), 1);
  checks.push("media upload dialog, selection controls, and Escape close");

  await cms.setViewportSize({ width: 390, height: 844 });
  const mediaDimensions = await cms.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  assert.ok(
    mediaDimensions.scrollWidth <= mediaDimensions.width,
    `Media Library overflows mobile viewport: ${JSON.stringify(mediaDimensions)}`,
  );
  await cms.screenshot({
    path: "../../docs/evidence/phase-6-cms-media-library-mobile-final.png",
    fullPage: true,
  });
  checks.push("CMS Media Library fits a 390px viewport without horizontal page overflow");

  await cms.goto(
    `${process.env.PHASE6_CMS_URL ?? "http://localhost:3001"}/design-review?screen=dashboard`,
    { waitUntil: "networkidle" },
  );
  for (const width of [390, 768, 1440]) {
    await cms.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    const dimensions = await cms.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    assert.ok(
      dimensions.scrollWidth <= dimensions.width,
      `Dashboard overflows at ${width}px: ${JSON.stringify(dimensions)}`,
    );
  }
  checks.push("CMS dashboard fits mobile, tablet, and desktop widths");

  for (const [path, expectedText] of [
    ["/id/products", "Informasi produk sedang disiapkan"],
    ["/id/portfolio", "Belum ada project untuk ditampilkan"],
    ["/id/download", "Belum ada rilis download"],
  ]) {
    const publicPage = await browser.newPage();
    const response = await publicPage.goto(
      `${process.env.PHASE6_WEB_URL ?? "http://localhost:3000"}${path}`,
      { waitUntil: "networkidle" },
    );
    assert.equal(response?.status(), 200);
    await assert.doesNotReject(publicPage.getByRole("heading", { name: expectedText }).waitFor());
    await publicPage.close();
  }
  checks.push("public catalog pages render designed empty states with no published data");

  const contact = await browser.newPage();
  await contact.goto(`${process.env.PHASE6_WEB_URL ?? "http://localhost:3000"}/id/contact`, {
    waitUntil: "networkidle",
  });
  await contact.getByRole("button", { name: "Kirim pesan" }).click();
  assert.ok((await contact.locator(".field-error").count()) >= 5);
  const invalidContact = await contact.request.post(
    `${process.env.PHASE6_WEB_URL ?? "http://localhost:3000"}/api/contact`,
    {
      data: {
        name: "Preview Person",
        email: "preview@example.invalid",
        subject: "Question",
        message: "A valid length message",
        consent: false,
      },
    },
  );
  assert.equal(invalidContact.status(), 400);
  const honeypot = await contact.request.post(
    `${process.env.PHASE6_WEB_URL ?? "http://localhost:3000"}/api/contact`,
    { data: { website: "bot-filled-field" } },
  );
  assert.equal(honeypot.status(), 200);
  const oversizedContact = await contact.request.post(
    `${process.env.PHASE6_WEB_URL ?? "http://localhost:3000"}/api/contact`,
    {
      data: {
        name: "Preview Person",
        email: "preview@example.invalid",
        subject: "Question",
        message: "x".repeat(5_001),
        consent: true,
      },
    },
  );
  assert.equal(oversizedContact.status(), 400);
  await contact.close();
  checks.push("contact form exposes inline/server validation and safely handles honeypot");

  console.log(`PASS ${checks.length} interaction checks`);
  for (const check of checks) console.log(`- ${check}`);
} finally {
  await browser.close();
}
