import type { MetadataRoute } from "next";
import { db } from "@galung/database";
import { absoluteUrl, localizedPath } from "./seo";

type Locale = "id" | "en";

export const dynamic = "force-dynamic";

function alternatePaths(
  locale: Locale,
  path: string,
  translations: Array<{ locale: Locale; slug: string }>,
) {
  const alternates: Record<string, string> = { [locale]: absoluteUrl(localizedPath(locale, path)) };
  for (const translation of translations) {
    alternates[translation.locale] = absoluteUrl(
      localizedPath(
        translation.locale,
        path.replace(/[^/]+$/, encodeURIComponent(translation.slug)),
      ),
    );
  }
  return alternates;
}

function staticEntry(locale: Locale, path: string, lastModified: Date, includeEnglish = true) {
  const languages: Record<string, string> = {
    id: absoluteUrl(localizedPath("id", path)),
  };
  if (includeEnglish) languages.en = absoluteUrl(localizedPath("en", path));
  return {
    url: absoluteUrl(localizedPath(locale, path)),
    lastModified,
    alternates: { languages },
  } satisfies MetadataRoute.Sitemap[number];
}

function entry(
  locale: Locale,
  path: string,
  lastModified: Date,
  translations: Array<{ locale: Locale; slug: string }> = [],
): MetadataRoute.Sitemap[number] {
  const url = absoluteUrl(localizedPath(locale, path));
  return {
    url,
    lastModified,
    alternates: { languages: alternatePaths(locale, path, translations) },
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticEntries: MetadataRoute.Sitemap = [
    staticEntry("id", "/articles", now),
    staticEntry("en", "/articles", now),
    staticEntry("id", "/products", now),
    staticEntry("en", "/products", now),
    staticEntry("id", "/portfolio", now),
    staticEntry("en", "/portfolio", now),
    staticEntry("id", "/download", now),
    staticEntry("en", "/download", now),
    staticEntry("id", "/contact", now),
    staticEntry("en", "/contact", now),
  ];

  try {
    const [homeTranslations, pages, posts, products, projects] = await Promise.all([
      db.pageTranslation.findMany({
        where: {
          isPublished: true,
          locale: { in: ["id", "en"] },
          page: { key: "home", status: "PUBLISHED" },
        },
        select: { locale: true },
      }),
      db.pageTranslation.findMany({
        where: { isPublished: true, page: { status: "PUBLISHED" } },
        select: {
          locale: true,
          slug: true,
          updatedAt: true,
          page: {
            select: {
              key: true,
              translations: {
                where: { isPublished: true },
                select: { locale: true, slug: true },
              },
            },
          },
        },
      }),
      db.postTranslation.findMany({
        where: { isPublished: true, post: { status: "PUBLISHED" } },
        select: {
          locale: true,
          slug: true,
          updatedAt: true,
          post: {
            select: {
              translations: {
                where: { isPublished: true },
                select: { locale: true, slug: true },
              },
            },
          },
        },
      }),
      db.productTranslation.findMany({
        where: { isPublished: true, product: { status: "PUBLISHED" } },
        select: {
          locale: true,
          slug: true,
          updatedAt: true,
          product: {
            select: {
              translations: {
                where: { isPublished: true },
                select: { locale: true, slug: true },
              },
            },
          },
        },
      }),
      db.portfolioTranslation.findMany({
        where: { isPublished: true, project: { status: "PUBLISHED" } },
        select: {
          locale: true,
          slug: true,
          updatedAt: true,
          project: {
            select: {
              translations: {
                where: { isPublished: true },
                select: { locale: true, slug: true },
              },
            },
          },
        },
      }),
    ]);
    const hasEnglishHome = homeTranslations.some((translation) => translation.locale === "en");
    staticEntries.unshift(staticEntry("id", "/", now, hasEnglishHome));
    if (hasEnglishHome) staticEntries.push(staticEntry("en", "/", now));

    const pageEntries = pages.flatMap((page) =>
      page.page.key === "home"
        ? []
        : [
            entry(
              page.locale,
              `/${encodeURIComponent(page.slug)}`,
              page.updatedAt,
              page.page.translations,
            ),
          ],
    );
    const postEntries = posts.map((post) =>
      entry(
        post.locale,
        `/articles/${encodeURIComponent(post.slug)}`,
        post.updatedAt,
        post.post.translations,
      ),
    );
    const productEntries = products.map((product) =>
      entry(
        product.locale,
        `/products/${encodeURIComponent(product.slug)}`,
        product.updatedAt,
        product.product.translations,
      ),
    );
    const portfolioEntries = projects.map((project) =>
      entry(
        project.locale,
        `/portfolio/${encodeURIComponent(project.slug)}`,
        project.updatedAt,
        project.project.translations,
      ),
    );
    return [
      ...staticEntries,
      ...pageEntries,
      ...postEntries,
      ...productEntries,
      ...portfolioEntries,
    ];
  } catch {
    console.error("[Galung web] Sitemap content lookup failed.");
    return staticEntries;
  }
}
