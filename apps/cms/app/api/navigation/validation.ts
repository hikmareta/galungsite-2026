import { db } from "@galung/database";
import { isSafeContentUrl } from "@galung/types";

type Link = { href: string };
type PageTarget = { locale: "id" | "en"; slug: string };
type ArticleTarget = { locale: "id" | "en"; slug: string };

export async function navigationLinksResolve(items: Link[]) {
  const pageTargets = new Map<string, PageTarget>();
  const articleTargets = new Map<string, ArticleTarget>();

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
    if (path === "/" || path === "/articles" || path === "/id/articles" || path === "/en/articles") continue;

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

    const page = path.match(/^\/(id|en)\/([^/]+)$/);
    if (page) {
      let slug: string;
      try {
        slug = decodeURIComponent(page[2]);
      } catch {
        return false;
      }
      const locale = page[1] as "id" | "en";
      pageTargets.set(`${locale}:${slug}`, { locale, slug });
      continue;
    }
    return false;
  }

  const [pages, articles] = await Promise.all([
    pageTargets.size
      ? db.pageTranslation.findMany({
          where: { OR: [...pageTargets.values()], page: { status: "PUBLISHED" } },
          select: { locale: true, slug: true },
        })
      : [],
    articleTargets.size
      ? db.postTranslation.findMany({
          where: { OR: [...articleTargets.values()], post: { status: "PUBLISHED" } },
          select: { locale: true, slug: true },
        })
      : [],
  ]);
  const availablePages = new Set(pages.map(({ locale, slug }) => `${locale}:${slug}`));
  const availableArticles = new Set(articles.map(({ locale, slug }) => `${locale}:${slug}`));
  return [...pageTargets.keys()].every((target) => availablePages.has(target)) &&
    [...articleTargets.keys()].every((target) => availableArticles.has(target));
}
