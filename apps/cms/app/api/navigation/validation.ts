import { db } from "@galung/database";
import { isSafeContentUrl } from "@galung/types";

type Link = { href: string };
type Target = { locale: "id" | "en"; slug: string };
const builtInPages = new Set([
  "/",
  "/en",
  "/articles",
  "/id/articles",
  "/en/articles",
  "/products",
  "/id/products",
  "/en/products",
  "/portfolio",
  "/id/portfolio",
  "/en/portfolio",
  "/download",
  "/id/download",
  "/en/download",
  "/contact",
  "/id/contact",
  "/en/contact",
]);

export async function navigationLinksResolve(items: Link[]) {
  const pageTargets = new Map<string, Target>();
  const articleTargets = new Map<string, Target>();
  const productTargets = new Map<string, Target>();
  const portfolioTargets = new Map<string, Target>();

  for (const item of items) {
    const href = item.href.trim();
    if (!isSafeContentUrl(href)) return false;
    if (!href.startsWith("/")) continue;
    let url: URL;
    try {
      url = new URL(href, "https://galung.id");
    } catch {
      return false;
    }
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (builtInPages.has(path)) continue;

    const article = path.match(/^\/(?:(id|en)\/)?articles\/([^/]+)$/);
    if (article) {
      let slug: string;
      try {
        slug = decodeURIComponent(article[2]);
      } catch {
        return false;
      }
      const locale = article[1] === "en" ? "en" : "id";
      articleTargets.set(`${locale}:${slug}`, { locale, slug });
      continue;
    }

    const localizedProduct = path.match(/^\/(?:(id|en)\/)?products\/([^/]+)$/);
    if (localizedProduct) {
      let slug: string;
      try {
        slug = decodeURIComponent(localizedProduct[2]);
      } catch {
        return false;
      }
      const locale = (localizedProduct[1] ?? "id") as "id" | "en";
      productTargets.set(`${locale}:${slug}`, { locale, slug });
      continue;
    }

    const localizedPortfolio = path.match(/^\/(?:(id|en)\/)?portfolio\/([^/]+)$/);
    if (localizedPortfolio) {
      let slug: string;
      try {
        slug = decodeURIComponent(localizedPortfolio[2]);
      } catch {
        return false;
      }
      const locale = (localizedPortfolio[1] ?? "id") as "id" | "en";
      portfolioTargets.set(`${locale}:${slug}`, { locale, slug });
      continue;
    }

    const page = path.match(/^\/(?:(id|en)\/)?([^/]+)$/);
    if (page) {
      let slug: string;
      try {
        slug = decodeURIComponent(page[2]);
      } catch {
        return false;
      }
      const locale = (page[1] ?? "id") as "id" | "en";
      pageTargets.set(`${locale}:${slug}`, { locale, slug });
      continue;
    }
    return false;
  }

  const [pages, articles, products, portfolio] = await Promise.all([
    pageTargets.size
      ? db.pageTranslation.findMany({
          where: {
            OR: [...pageTargets.values()],
            isPublished: true,
            page: { status: "PUBLISHED" },
          },
          select: { locale: true, slug: true },
        })
      : [],
    articleTargets.size
      ? db.postTranslation.findMany({
          where: {
            OR: [...articleTargets.values()],
            isPublished: true,
            post: { status: "PUBLISHED" },
          },
          select: { locale: true, slug: true },
        })
      : [],
    productTargets.size
      ? db.productTranslation.findMany({
          where: {
            OR: [...productTargets.values()],
            isPublished: true,
            product: { status: "PUBLISHED" },
          },
          select: { locale: true, slug: true },
        })
      : [],
    portfolioTargets.size
      ? db.portfolioTranslation.findMany({
          where: {
            OR: [...portfolioTargets.values()],
            isPublished: true,
            project: { status: "PUBLISHED" },
          },
          select: { locale: true, slug: true },
        })
      : [],
  ]);
  const available = (rows: Array<{ locale: string; slug: string }>) =>
    new Set(rows.map(({ locale, slug }) => `${locale}:${slug}`));
  const availablePages = available(pages);
  const availableArticles = available(articles);
  const availableProducts = available(products);
  const availablePortfolio = available(portfolio);
  return (
    [...pageTargets.keys()].every((target) => availablePages.has(target)) &&
    [...articleTargets.keys()].every((target) => availableArticles.has(target)) &&
    [...productTargets.keys()].every((target) => availableProducts.has(target)) &&
    [...portfolioTargets.keys()].every((target) => availablePortfolio.has(target))
  );
}
