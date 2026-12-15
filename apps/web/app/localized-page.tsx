import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageSections } from "@galung/ui";
import { SiteFrame } from "./site-frame";
import { getPublishedArticles, reportContentDatabaseUnavailable } from "./content";
import { getPublishedPageBySlug, type PublicLocale } from "./public-content";
import { localizedMetadata, localizedPath } from "./seo";
import { BreadcrumbStructuredData } from "./structured-data";

export async function getLocalizedCmsPage(locale: PublicLocale, slug: string) {
  try {
    return await getPublishedPageBySlug(locale, slug);
  } catch {
    reportContentDatabaseUnavailable(`${locale} page`);
    return null;
  }
}

export async function localizedCmsPageMetadata(
  locale: PublicLocale,
  slug: string,
): Promise<Metadata> {
  const page = await getLocalizedCmsPage(locale, slug);
  if (!page) {
    return {
      title: locale === "id" ? "Halaman tidak ditemukan | Galung" : "Page not found | Galung",
      robots: { index: false },
    };
  }
  const paired = page.page.translations.find((translation) => translation.locale !== locale);
  return localizedMetadata({
    locale,
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.description,
    path: `/${encodeURIComponent(page.slug)}`,
    alternates: paired
      ? { [paired.locale]: localizedPath(paired.locale, `/${encodeURIComponent(paired.slug)}`) }
      : undefined,
  });
}

export async function LocalizedCmsPage({
  locale,
  slug,
}: {
  locale: PublicLocale;
  slug: string;
}) {
  const page = await getLocalizedCmsPage(locale, slug);
  if (!page) notFound();
  const articles = await getPublishedArticles(locale);
  const path = localizedPath(locale, `/${encodeURIComponent(page.slug)}`);
  return (
    <SiteFrame locale={locale} currentPath={path}>
      <BreadcrumbStructuredData
        items={[
          { name: "Galung", url: "https://galung.id" },
          { name: page.title, url: `https://galung.id${path}` },
        ]}
      />
      <PageSections
        sections={page.sections}
        articles={articles}
        articleBaseUrl={locale === "en" ? "/en" : ""}
      />
    </SiteFrame>
  );
}
