import { notFound } from "next/navigation";
import { PageSections } from "@galung/ui";
import { getPublishedArticles } from "../../content";
import { SiteFrame } from "../../site-frame";

export const dynamic = "force-dynamic";
export default async function LocalizedArticlesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "id" && locale !== "en") notFound();
  const validLocale: "id" | "en" = locale;
  const articles = await getPublishedArticles(validLocale);
  return <SiteFrame locale={validLocale}><section className="page-section"><p className="page-eyebrow">{validLocale === "id" ? "JURNAL GALUNG" : "GALUNG JOURNAL"}</p><h1>{validLocale === "id" ? "Artikel" : "Articles"}</h1><PageSections sections={[{ type: "article-listing", data: { heading: validLocale === "id" ? "Artikel terbaru" : "Latest articles", count: 24 } }]} articles={articles} articleBaseUrl={validLocale === "en" ? "/en" : ""} /></section></SiteFrame>;
}
