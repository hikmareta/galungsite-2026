import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const webBaseUrl = process.env.WEB_BASE_URL ?? "http://localhost:3000";

async function signIn(page: Page) {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  const response = await page.request.post("/api/auth/login", {
    data: { email: adminEmail, password: adminPassword },
  });
  expect(response.status()).toBe(200);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function cmsApi(page: Page, path: string, method = "GET", data?: unknown) {
  const response = await page.request.fetch(path, {
    method,
    ...(data === undefined ? {} : { data }),
  });
  return { response, body: await response.json().catch(() => null) };
}

async function html(request: APIRequestContext, path: string) {
  const response = await request.get(`${webBaseUrl}${path}`);
  return { response, text: await response.text() };
}

function expectCanonical(text: string, path: string) {
  expect(text).toContain(`<link rel="canonical" href="${webBaseUrl}${path}"/>`);
  expect(text).toContain(`property="og:title"`);
  expect(text).toContain(`type="application/ld+json"`);
}

function expectUnavailable(text: string, title: string) {
  expect(text).not.toContain(title);
  expect(text).toContain("Halaman tidak ditemukan");
  expect(text).toMatch(/name="robots"[^>]+noindex|content="[^"]*noindex[^"]*"[^>]+name="robots"/);
}

test("bilingual publishing and crawler metadata after migration 0012", async ({
  page,
  request,
}) => {
  test.setTimeout(180_000);
  expect(adminEmail).toBeTruthy();
  expect(adminPassword).toBeTruthy();

  const suffix = randomUUID().replaceAll("-", "").slice(0, 10);
  const pageKey = `phase7-page-${suffix}`;
  const pageIdSlug = `phase7-id-${suffix}`;
  const pageEnSlug = `phase7-en-${suffix}`;
  const articleIdSlug = `phase7-article-id-${suffix}`;
  const articleEnSlug = `phase7-article-en-${suffix}`;
  const productKey = `phase7-product-${suffix}`;
  const productIdSlug = `phase7-product-id-${suffix}`;
  const productEnSlug = `phase7-product-en-${suffix}`;
  const portfolioIdSlug = `phase7-portfolio-id-${suffix}`;
  const portfolioEnSlug = `phase7-portfolio-en-${suffix}`;
  const redirectSource = `/phase7-redirect-${suffix}`;
  let pageId: string | undefined;
  let articleId: string | undefined;
  let productId: string | undefined;
  let portfolioId: string | undefined;
  let redirectId: string | undefined;

  try {
    await signIn(page);

    const createdPage = await cmsApi(page, "/api/pages", "POST", {
      key: pageKey,
      title: `Fase 7 Indonesia ${suffix}`,
      slug: pageIdSlug,
      locale: "id",
      seoTitle: `SEO Indonesia ${suffix}`,
      seoDescription: `Deskripsi SEO Indonesia ${suffix}`,
      sections: [],
    });
    expect(createdPage.response.status()).toBe(201);
    pageId = createdPage.body.page.id;

    const englishPage = await cmsApi(page, `/api/pages/${pageId}`, "PATCH", {
      locale: "en",
      title: `Phase 7 English ${suffix}`,
      slug: pageEnSlug,
      seoTitle: `English SEO ${suffix}`,
      seoDescription: `English SEO description ${suffix}`,
      sections: [],
    });
    expect(englishPage.response.status()).toBe(200);

    const publishedPage = await cmsApi(page, `/api/pages/${pageId}`, "PATCH", {
      status: "PUBLISHED",
    });
    expect(publishedPage.response.status()).toBe(200);
    const unpublishedEnglishPage = await cmsApi(page, `/api/pages/${pageId}`, "PATCH", {
      locale: "en",
      isPublished: false,
    });
    expect(unpublishedEnglishPage.response.status()).toBe(200);
    expect(
      unpublishedEnglishPage.body.page.translations.find(
        (translation: { locale: string }) => translation.locale === "en",
      ).isPublished,
    ).toBe(false);

    const idPageBeforeEnglish = await html(request, `/${pageIdSlug}`);
    expect(idPageBeforeEnglish.response.status()).toBe(200);
    expectCanonical(idPageBeforeEnglish.text, `/${pageIdSlug}`);
    expect(idPageBeforeEnglish.text).not.toContain(`/en/${pageEnSlug}`);
    const unpublishedEnglishPageResponse = await html(request, `/en/${pageEnSlug}`);
    expectUnavailable(unpublishedEnglishPageResponse.text, `Phase 7 English ${suffix}`);

    const publishedEnglishPage = await cmsApi(page, `/api/pages/${pageId}`, "PATCH", {
      locale: "en",
      isPublished: true,
    });
    expect(publishedEnglishPage.response.status()).toBe(200);
    const idPage = await html(request, `/${pageIdSlug}`);
    const enPage = await html(request, `/en/${pageEnSlug}`);
    expect(idPage.response.status()).toBe(200);
    expect(enPage.response.status()).toBe(200);
    expect(idPage.text).toContain(`/en/${pageEnSlug}`);
    expect(enPage.text).toContain(`href="${webBaseUrl}/${pageIdSlug}"`);

    const categories = await cmsApi(page, "/api/taxonomy/categories");
    expect(categories.response.status()).toBe(200);
    const categoryId = categories.body.items[0]?.id;
    expect(categoryId).toBeTruthy();

    const createdArticle = await cmsApi(page, "/api/articles", "POST", {
      locale: "id",
      title: `Artikel Indonesia ${suffix}`,
      slug: articleIdSlug,
      excerpt: `Ringkasan artikel ${suffix}`,
      html: `<p>Artikel Indonesia ${suffix}</p>`,
      seoTitle: `SEO artikel Indonesia ${suffix}`,
      seoDescription: `Deskripsi artikel Indonesia ${suffix}`,
      categoryIds: [categoryId],
      tagIds: [],
      relatedIds: [],
    });
    expect(createdArticle.response.status()).toBe(201);
    articleId = createdArticle.body.article.id;

    const englishArticle = await cmsApi(page, `/api/articles/${articleId}`, "PATCH", {
      locale: "en",
      title: `English Article ${suffix}`,
      slug: articleEnSlug,
      excerpt: `English article summary ${suffix}`,
      html: `<p>English article ${suffix}</p>`,
      seoTitle: `English article SEO ${suffix}`,
      seoDescription: `English article description ${suffix}`,
      categoryIds: [categoryId],
      tagIds: [],
      relatedIds: [],
    });
    expect(englishArticle.response.status()).toBe(200);

    const publishedArticle = await cmsApi(page, `/api/articles/${articleId}`, "PATCH", {
      status: "PUBLISHED",
    });
    expect(publishedArticle.response.status()).toBe(200);
    const unpublishedEnglishArticle = await cmsApi(page, `/api/articles/${articleId}`, "PATCH", {
      locale: "en",
      isPublished: false,
    });
    expect(unpublishedEnglishArticle.response.status()).toBe(200);
    expect((await html(request, `/articles/${articleIdSlug}`)).response.status()).toBe(200);
    const unpublishedEnglishArticleResponse = await html(
      request,
      `/en/articles/${articleEnSlug}`,
    );
    expectUnavailable(unpublishedEnglishArticleResponse.text, `English Article ${suffix}`);

    const publishedEnglishArticle = await cmsApi(page, `/api/articles/${articleId}`, "PATCH", {
      locale: "en",
      isPublished: true,
    });
    expect(publishedEnglishArticle.response.status()).toBe(200);
    const articlePage = await html(request, `/articles/${articleIdSlug}`);
    const englishArticlePage = await html(request, `/en/articles/${articleEnSlug}`);
    expect(articlePage.response.status()).toBe(200);
    expect(englishArticlePage.response.status()).toBe(200);
    expectCanonical(articlePage.text, `/articles/${articleIdSlug}`);
    expect(articlePage.text).toContain(`hrefLang="en"`);
    expect(articlePage.text).toContain(`Article`);

    const createdProduct = await cmsApi(page, "/api/products", "POST", {
      key: productKey,
      status: "DRAFT",
      featuredImageId: null,
      translations: [
        {
          locale: "id",
          title: `Produk Indonesia ${suffix}`,
          slug: productIdSlug,
          description: `Deskripsi produk Indonesia ${suffix}`,
          features: ["Fitur"],
          howItWorks: ["Langkah"],
          useCases: ["Sekolah"],
        },
        {
          locale: "en",
          title: `English Product ${suffix}`,
          slug: productEnSlug,
          description: `English product description ${suffix}`,
          features: ["Feature"],
          howItWorks: ["Step"],
          useCases: ["Schools"],
        },
      ],
    });
    expect(createdProduct.response.status(), JSON.stringify(createdProduct.body)).toBe(201);
    productId = createdProduct.body.product.id;
    const publishedProduct = await cmsApi(page, "/api/products", "PATCH", {
      id: productId,
      status: "PUBLISHED",
    });
    expect(publishedProduct.response.status()).toBe(200);
    expect((await html(request, `/products/${productIdSlug}`)).response.status()).toBe(200);
    expect((await html(request, `/en/products/${productEnSlug}`)).response.status()).toBe(200);

    const createdPortfolio = await cmsApi(page, "/api/portfolio", "POST", {
      status: "DRAFT",
      category: "Phase 7",
      year: 2026,
      gallery: [],
      translations: [
        {
          locale: "id",
          title: `Portfolio Indonesia ${suffix}`,
          slug: portfolioIdSlug,
          excerpt: "Ringkasan Indonesia",
          description: "Deskripsi Indonesia",
        },
        {
          locale: "en",
          title: `English Portfolio ${suffix}`,
          slug: portfolioEnSlug,
          excerpt: "English summary",
          description: "English description",
        },
      ],
    });
    expect(createdPortfolio.response.status()).toBe(201);
    portfolioId = createdPortfolio.body.project.id;
    const publishedPortfolio = await cmsApi(page, "/api/portfolio", "PATCH", {
      id: portfolioId,
      status: "PUBLISHED",
    });
    expect(publishedPortfolio.response.status()).toBe(200);
    expect((await html(request, `/portfolio/${portfolioIdSlug}`)).response.status()).toBe(200);
    expect((await html(request, `/en/portfolio/${portfolioEnSlug}`)).response.status()).toBe(200);

    const robots = await request.get(`${webBaseUrl}/robots.txt`);
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Disallow: /api/");
    expect(await robots.text()).toContain("Sitemap:");

    const sitemap = await request.get(`${webBaseUrl}/sitemap.xml`);
    const sitemapText = await sitemap.text();
    expect(sitemap.status()).toBe(200);
    expect(sitemapText).toContain(`${webBaseUrl}/${pageIdSlug}`);
    expect(sitemapText).toContain(`${webBaseUrl}/en/${pageEnSlug}`);
    expect(sitemapText).toContain(`${webBaseUrl}/articles/${articleIdSlug}`);
    expect(sitemapText).toContain(`${webBaseUrl}/en/articles/${articleEnSlug}`);
    expect(sitemapText).not.toContain("phase7-draft-never-published");

    const createdRedirect = await cmsApi(page, "/api/redirects", "POST", {
      source: redirectSource,
      destination: `/${pageIdSlug}`,
      statusCode: 301,
    });
    expect(createdRedirect.response.status()).toBe(201);
    redirectId = createdRedirect.body.redirect.id;
    const redirected = await request.get(`${webBaseUrl}${redirectSource}`);
    expect(redirected.status()).toBe(200);
    expect(redirected.url()).toMatch(new RegExp(`${pageIdSlug}$`));
  } finally {
    if (redirectId) await cmsApi(page, `/api/redirects?id=${redirectId}`, "DELETE");
    if (portfolioId) await cmsApi(page, `/api/portfolio?id=${portfolioId}`, "DELETE");
    if (productId) await cmsApi(page, `/api/products?id=${productId}`, "DELETE");
    if (articleId) await cmsApi(page, `/api/articles/${articleId}`, "DELETE");
    if (pageId) await cmsApi(page, `/api/pages/${pageId}`, "DELETE");
  }
});
