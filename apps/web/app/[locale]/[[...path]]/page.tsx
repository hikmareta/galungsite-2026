import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { PageSections } from "@galung/ui";
import { SiteFrame } from "../../site-frame";
import {
  getActiveRedirect,
  getPublishedArticles,
  getPublishedPageBySlug,
} from "../../public-content";
import { localizedMetadata, localizedPath } from "../../seo";
import { BreadcrumbStructuredData } from "../../structured-data";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; path?: string[] }> };

async function getDefaultPage(slug: string) {
  try {
    return await getPublishedPageBySlug("id", slug);
  } catch {
    return null;
  }
}

async function resolveSlug(params: Props["params"]) {
  const { locale, path } = await params;
  if (locale === "id" || locale === "en" || path?.length) return null;
  return { slug: locale };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolved = await resolveSlug(params);
  if (!resolved) return { title: "Halaman tidak ditemukan | Galung", robots: { index: false } };
  const page = await getDefaultPage(resolved.slug);
  if (!page) return { title: "Halaman tidak ditemukan | Galung", robots: { index: false } };
  const paired = page.page.translations.find((translation) => translation.locale === "en");
  return localizedMetadata({
    locale: "id",
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.description,
    path: `/${encodeURIComponent(page.slug)}`,
    alternates: paired
      ? { en: localizedPath("en", `/${encodeURIComponent(paired.slug)}`) }
      : undefined,
  });
}

export default async function DefaultCmsPage({ params }: Props) {
  const resolved = await resolveSlug(params);
  if (!resolved) notFound();
  const redirectRecord = await getActiveRedirect(`/${resolved.slug}`);
  if (redirectRecord) {
    if (redirectRecord.statusCode === 301 || redirectRecord.statusCode === 308)
      permanentRedirect(redirectRecord.destination);
    redirect(redirectRecord.destination);
  }
  const page = await getDefaultPage(resolved.slug);
  if (!page) notFound();
  const articles = await getPublishedArticles("id");
  const path = `/${encodeURIComponent(page.slug)}`;
  return (
    <SiteFrame locale="id" currentPath={path}>
      <BreadcrumbStructuredData
        items={[
          { name: "Galung", url: "https://galung.id" },
          { name: page.title, url: `https://galung.id${path}` },
        ]}
      />
      <PageSections sections={page.sections} articles={articles} />
    </SiteFrame>
  );
}
