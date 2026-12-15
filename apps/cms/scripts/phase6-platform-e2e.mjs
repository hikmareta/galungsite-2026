import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const webUrl = process.env.PHASE6_WEB_URL ?? "http://localhost:3000";
const cmsUrl = process.env.PHASE6_CMS_URL ?? "http://localhost:3001";
const adminEmail = process.env.PHASE6_ADMIN_EMAIL;
const adminPassword = process.env.PHASE6_ADMIN_PASSWORD;
if (!adminEmail || !adminPassword)
  throw new Error(
    "Set PHASE6_ADMIN_EMAIL and PHASE6_ADMIN_PASSWORD for the isolated local E2E run.",
  );

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
const page = await context.newPage();
const checks = [];

async function api(url, method = "GET", data) {
  return page.evaluate(
    async ({ url, method, data }) => {
      const response = await fetch(url, {
        method,
        ...(data
          ? { headers: { "content-type": "application/json" }, body: JSON.stringify(data) }
          : {}),
      });
      return { status: response.status, body: await response.json() };
    },
    { url, method, data },
  );
}

async function login(target, email, password) {
  await target.goto(`${cmsUrl}/login`, { waitUntil: "networkidle" });
  await target.getByLabel("Email").fill(email);
  await target.getByLabel("Password").fill(password);
  await target.getByRole("button", { name: "Masuk" }).click();
  await target.waitForURL(`${cmsUrl}/dashboard`);
}

try {
  await login(page, adminEmail, adminPassword);

  const productCreate = await api(`${cmsUrl}/api/products`, "POST", {
    key: "phase6-e2e-angklung",
    status: "DRAFT",
    featuredImageId: null,
    translations: [
      {
        locale: "id",
        title: "Produk E2E Angklung",
        slug: "produk-e2e-angklung",
        tagline: "Visual music",
        description: "Produk yang dibuat pada database E2E lokal.",
        features: ["Panduan visual"],
        howItWorks: ["Pilih lagu", "Ikuti petunjuk visual"],
        useCases: ["Sekolah"],
      },
      {
        locale: "en",
        title: "E2E Angklung Product",
        slug: "e2e-angklung-product",
        tagline: "Visual music",
        description: "Product created in the isolated local E2E database.",
        features: ["Visual guidance"],
        howItWorks: ["Choose a song", "Follow the visual cues"],
        useCases: ["Schools"],
      },
    ],
  });
  assert.equal(productCreate.status, 201, JSON.stringify(productCreate.body));
  const productId = productCreate.body.product.id;
  const productPublish = await api(`${cmsUrl}/api/products`, "PATCH", {
    id: productId,
    status: "PUBLISHED",
  });
  assert.equal(productPublish.status, 200, JSON.stringify(productPublish.body));
  checks.push("product bilingual CRUD and publish");

  const portfolioCreate = await api(`${cmsUrl}/api/portfolio`, "POST", {
    status: "DRAFT",
    category: "Education",
    year: 2026,
    coverImageId: null,
    gallery: [],
    translations: [
      {
        locale: "id",
        title: "Project E2E Angklung",
        slug: "project-e2e-angklung",
        excerpt: "Ringkasan project lokal.",
        description: "Deskripsi project untuk pengujian database lokal.",
      },
      {
        locale: "en",
        title: "E2E Angklung Project",
        slug: "e2e-angklung-project",
        excerpt: "Local project summary.",
        description: "Project description for local database verification.",
      },
    ],
  });
  assert.equal(portfolioCreate.status, 201, JSON.stringify(portfolioCreate.body));
  const portfolioId = portfolioCreate.body.project.id;
  const portfolioPublish = await api(`${cmsUrl}/api/portfolio`, "PATCH", {
    id: portfolioId,
    status: "PUBLISHED",
  });
  assert.equal(portfolioPublish.status, 200, JSON.stringify(portfolioPublish.body));
  for (let index = 2; index <= 10; index += 1) {
    const additional = await api(`${cmsUrl}/api/portfolio`, "POST", {
      status: "PUBLISHED",
      category: "Education",
      year: 2026,
      coverImageId: null,
      gallery: [],
      translations: [
        {
          locale: "id",
          title: `Project E2E ${index}`,
          slug: `project-e2e-${index}`,
          excerpt: "Portfolio pagination fixture.",
          description: "Isolated local pagination test.",
        },
      ],
    });
    assert.equal(additional.status, 201, JSON.stringify(additional.body));
  }
  const portfolioPageTwo = await context.request.get(`${webUrl}/id/portfolio?page=2`);
  assert.equal(portfolioPageTwo.status(), 200);
  assert.match(await portfolioPageTwo.text(), /Halaman 2 dari 2/);
  checks.push("portfolio CRUD, bilingual slug, filters, and server pagination");

  const invalidRelease = await api(`${cmsUrl}/api/downloads`, "POST", {
    productId,
    locale: "id",
    platform: "windows",
    version: "0.0.0-invalid",
    downloadUrl: "http://downloads.example.invalid/installer.zip",
    systemRequirements: ["Windows 10"],
    installationGuide: ["Install"],
    faq: [],
    isPublished: false,
  });
  assert.equal(invalidRelease.status, 400);
  const releaseCreate = await api(`${cmsUrl}/api/downloads`, "POST", {
    productId,
    locale: "id",
    platform: "windows",
    version: "6.7.1-e2e",
    downloadUrl: "/downloads/phase6-e2e.zip",
    fileName: "phase6-e2e.zip",
    sizeBytes: 2048,
    checksum: "e2e-checksum",
    systemRequirements: ["Windows 10 or newer"],
    installationGuide: ["Download the verified package."],
    faq: [{ question: "Where is this stored?", answer: "In the isolated local E2E database." }],
    releaseNotes: "Local E2E only.",
    isPublished: true,
    releasedAt: null,
  });
  assert.equal(releaseCreate.status, 201, JSON.stringify(releaseCreate.body));
  checks.push("download release validation and publish");

  const categoriesResponse = await api(`${cmsUrl}/api/taxonomy/categories`);
  assert.equal(categoriesResponse.status, 200, JSON.stringify(categoriesResponse.body));
  const articleCategory =
    categoriesResponse.body.items.find((item) => item.slug === "berita-galung") ??
    categoriesResponse.body.items[0];
  assert.ok(articleCategory);
  const articleCreate = await api(`${cmsUrl}/api/articles`, "POST", {
    locale: "id",
    title: "Artikel E2E Pencarian",
    slug: "artikel-e2e-pencarian",
    excerpt: "Artikel untuk menguji pencarian berita.",
    html: "<p>Konten artikel pengujian.</p>",
    categoryIds: [articleCategory.id],
    tagIds: [],
    relatedIds: [],
  });
  assert.equal(articleCreate.status, 201, JSON.stringify(articleCreate.body));
  const articleId = articleCreate.body.article.id;
  const articlePublish = await api(`${cmsUrl}/api/articles/${articleId}`, "PATCH", {
    status: "PUBLISHED",
  });
  assert.equal(articlePublish.status, 200, JSON.stringify(articlePublish.body));
  for (let index = 2; index <= 13; index += 1) {
    const additional = await api(`${cmsUrl}/api/articles`, "POST", {
      locale: "id",
      title: `Berita E2E ${index}`,
      slug: `berita-e2e-${index}`,
      excerpt: "News pagination fixture.",
      html: "<p>Isolated local pagination test.</p>",
      categoryIds: [articleCategory.id],
      tagIds: [],
      relatedIds: [],
    });
    assert.equal(additional.status, 201, JSON.stringify(additional.body));
    const publish = await api(`${cmsUrl}/api/articles/${additional.body.article.id}`, "PATCH", {
      status: "PUBLISHED",
    });
    assert.equal(publish.status, 200, JSON.stringify(publish.body));
  }
  const newsResponse = await context.request.get(
    `${webUrl}/id/articles?q=${encodeURIComponent("E2E Pencarian")}`,
  );
  assert.equal(newsResponse.status(), 200);
  assert.match(await newsResponse.text(), /Artikel E2E Pencarian/);
  const newsCategory = await context.request.get(
    `${webUrl}/id/articles?category=${encodeURIComponent(articleCategory.slug)}`,
  );
  assert.equal(newsCategory.status(), 200);
  assert.match(await newsCategory.text(), /Berita Galung/);
  const newsPageTwo = await context.request.get(`${webUrl}/id/articles?page=2`);
  assert.equal(newsPageTwo.status(), 200);
  assert.match(await newsPageTwo.text(), /Halaman 2 dari 2/);
  checks.push("published news search, CMS taxonomy and server pagination");

  const productsResponse = await context.request.get(`${webUrl}/id/products`);
  assert.equal(productsResponse.status(), 200);
  assert.match(await productsResponse.text(), /Produk E2E Angklung/);
  const productDetail = await context.request.get(`${webUrl}/id/products/produk-e2e-angklung`);
  assert.equal(productDetail.status(), 200);
  assert.match(await productDetail.text(), /Ikuti petunjuk visual/);
  const englishProductDetail = await context.request.get(
    `${webUrl}/en/products/e2e-angklung-product`,
  );
  assert.equal(englishProductDetail.status(), 200);
  assert.match(await englishProductDetail.text(), /E2E Angklung Product/);

  const portfolioResponse = await context.request.get(
    `${webUrl}/id/portfolio?q=Project%20E2E&category=Education`,
  );
  assert.equal(portfolioResponse.status(), 200);
  assert.match(await portfolioResponse.text(), /Project E2E/);
  const portfolioDetail = await context.request.get(`${webUrl}/id/portfolio/project-e2e-angklung`);
  assert.equal(portfolioDetail.status(), 200);
  assert.match(await portfolioDetail.text(), /Deskripsi project untuk pengujian/);
  const englishPortfolioDetail = await context.request.get(
    `${webUrl}/en/portfolio/e2e-angklung-project`,
  );
  assert.equal(englishPortfolioDetail.status(), 200);
  assert.match(await englishPortfolioDetail.text(), /E2E Angklung Project/);
  checks.push("published product and portfolio list/detail/search pages");

  const downloadPage = await context.request.get(`${webUrl}/id/download?platform=windows`);
  assert.equal(downloadPage.status(), 200);
  assert.match(await downloadPage.text(), /6\.7\.1-e2e/);
  assert.match(await downloadPage.text(), /Windows 10 or newer/);
  checks.push("published localized download release and requirements");

  const contactResponse = await context.request.post(`${webUrl}/api/contact`, {
    data: {
      name: "E2E Contact",
      email: "phase6-contact@localhost.invalid",
      subject: "E2E inbox check",
      message: "A local test message for the Galung inbox.",
      consent: true,
    },
  });
  assert.equal(contactResponse.status(), 201, await contactResponse.text());
  const missingConsent = await context.request.post(`${webUrl}/api/contact`, {
    data: {
      name: "E2E Missing Consent",
      email: "phase6-no-consent@localhost.invalid",
      subject: "Consent test",
      message: "This should not be stored without consent.",
    },
  });
  assert.equal(missingConsent.status(), 400);
  for (const attempt of [2, 3]) {
    const repeat = await context.request.post(`${webUrl}/api/contact`, {
      data: {
        name: "E2E Contact",
        email: "phase6-contact@localhost.invalid",
        subject: `E2E repeat ${attempt}`,
        message: "A local test message for the Galung inbox.",
        consent: true,
      },
    });
    assert.equal(repeat.status(), 201, await repeat.text());
  }
  const rateLimited = await context.request.post(`${webUrl}/api/contact`, {
    data: {
      name: "E2E Contact",
      email: "phase6-contact@localhost.invalid",
      subject: "E2E rate limit",
      message: "A local test message for the Galung inbox.",
      consent: true,
    },
  });
  assert.equal(rateLimited.status(), 429);
  const contactPage = await context.newPage();
  await contactPage.goto(`${webUrl}/id/contact`, { waitUntil: "networkidle" });
  await contactPage.getByLabel("Nama").fill("E2E Form Contact");
  await contactPage.getByLabel("Email", { exact: true }).fill("phase6-form@localhost.invalid");
  await contactPage.getByLabel("Subjek").fill("E2E form success state");
  await contactPage
    .getByRole("textbox", { name: "Pesan" })
    .fill("A valid contact message sent through the public form UI.");
  await contactPage.getByLabel(/Saya setuju Galung/).check();
  await contactPage.getByRole("button", { name: "Kirim pesan" }).click();
  await contactPage
    .getByRole("status")
    .getByText(/pesan anda sudah diterima/i)
    .waitFor();
  await contactPage.close();
  const inbox = await api(`${cmsUrl}/api/contact`);
  assert.equal(inbox.status, 200, JSON.stringify(inbox.body));
  const submission = inbox.body.submissions.find((item) => item.subject === "E2E inbox check");
  assert.ok(submission);
  const statusResponse = await api(`${cmsUrl}/api/contact`, "PATCH", {
    id: submission.id,
    status: "IN_PROGRESS",
  });
  assert.equal(statusResponse.status, 200, JSON.stringify(statusResponse.body));

  const roles = await api(`${cmsUrl}/api/roles`);
  const editorRole = roles.body.roles.find((role) => role.name === "EDITOR");
  assert.ok(editorRole);
  const editorPermissionIds = roles.body.permissions
    .filter((permission) => !["content.publish", "contact.manage"].includes(permission.key))
    .map((permission) => permission.id);
  const restrictEditor = await api(`${cmsUrl}/api/roles`, "PATCH", {
    roleId: editorRole.id,
    permissionIds: editorPermissionIds,
  });
  assert.equal(restrictEditor.status, 200, JSON.stringify(restrictEditor.body));
  const editorCreate = await api(`${cmsUrl}/api/users`, "POST", {
    name: "Phase6 Editor",
    email: "phase6-editor@localhost.invalid",
    password: "LocalEditorPassword-9281",
    roleIds: [editorRole.id],
  });
  assert.equal(editorCreate.status, 201, JSON.stringify(editorCreate.body));
  const editorContext = await browser.newContext();
  const editorPage = await editorContext.newPage();
  await login(editorPage, "phase6-editor@localhost.invalid", "LocalEditorPassword-9281");
  const forbiddenInbox = await editorPage.request.get(`${cmsUrl}/api/contact`);
  assert.equal(forbiddenInbox.status(), 403);
  const forbiddenProductPublish = await editorPage.request.patch(`${cmsUrl}/api/products`, {
    data: { id: productId, status: "DRAFT" },
  });
  assert.equal(forbiddenProductPublish.status(), 403);
  await editorContext.close();
  checks.push("contact persistence/status workflow and product/contact RBAC restrictions");

  const dashboardResponse = await page.goto(`${cmsUrl}/dashboard?range=7d`, {
    waitUntil: "networkidle",
  });
  assert.equal(dashboardResponse?.status(), 200);
  await page.getByRole("heading", { name: "Website Analytics" }).waitFor();
  await page.getByText("Analytics belum tersedia").waitFor();
  await page.getByText("Portfolio projects").waitFor();
  await page.screenshot({
    path: "../../docs/evidence/phase-6-cms-dashboard-e2e.png",
    fullPage: true,
  });
  checks.push("dashboard database counts/date filter with truthful analytics empty state");

  for (const [route, file] of [
    ["/products", "phase-6-cms-products-e2e.png"],
    ["/portfolio", "phase-6-cms-portfolio-e2e.png"],
    ["/downloads", "phase-6-cms-downloads-e2e.png"],
    ["/contacts", "phase-6-cms-contacts-e2e.png"],
  ]) {
    const response = await page.goto(`${cmsUrl}${route}`, { waitUntil: "networkidle" });
    assert.equal(response?.status(), 200);
    await page.screenshot({ path: `../../docs/evidence/${file}`, fullPage: true });
  }

  for (const [route, file] of [
    ["/id/products/produk-e2e-angklung", "phase-6-web-product-e2e.png"],
    ["/id/portfolio/project-e2e-angklung", "phase-6-web-portfolio-e2e.png"],
    ["/id/download?platform=windows", "phase-6-web-download-e2e.png"],
    ["/id/articles?q=E2E%20Pencarian", "phase-6-web-news-search-e2e.png"],
  ]) {
    const publicPage = await context.newPage();
    const response = await publicPage.goto(`${webUrl}${route}`, { waitUntil: "networkidle" });
    assert.equal(response?.status(), 200);
    await publicPage.evaluate(async () => {
      await Promise.all(
        Array.from(document.images).map((image) => image.decode().catch(() => undefined)),
      );
    });
    await publicPage.screenshot({ path: `../../docs/evidence/${file}`, fullPage: true });
    await publicPage.close();
  }

  console.log(`PASS ${checks.length} local PostgreSQL E2E groups`);
  for (const check of checks) console.log(`- ${check}`);
} finally {
  await browser.close();
}
