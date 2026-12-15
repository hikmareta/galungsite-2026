import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@galung/database";
import { PageSections } from "@galung/ui";
import { SiteFrame } from "../../site-frame";
import { getPublishedArticles } from "../../content";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; slug: string }> };
async function getPage(params: Props["params"]) {
  const { locale, slug } = await params;
  if (locale !== "id" && locale !== "en") return null;
  const validLocale: "id" | "en" = locale;
  try {
    const translation = await db.pageTranslation.findFirst({ where: { locale: validLocale, slug, page: { status: "PUBLISHED" } }, include: { page: true } });
    return translation ? { translation, locale: validLocale } : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const content = await getPage(params);
  if (!content) return { title: "Halaman tidak ditemukan | Galung" };
  return { title: content.translation.title, description: content.translation.description ?? undefined, alternates: { canonical: `/${content.locale}/${content.translation.slug}` } };
}

export default async function PublicPage({ params }: Props) {
  const content = await getPage(params);
  if (!content) notFound();
  const articles = await getPublishedArticles(content.locale);
  return <SiteFrame locale={content.locale} currentPath={`/${content.locale}/${encodeURIComponent(content.translation.slug)}`}><PageSections sections={content.translation.sections} articles={articles} articleBaseUrl={content.locale === "en" ? "/en" : ""} /></SiteFrame>;
}
