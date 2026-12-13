import type { Metadata } from "next";
import { PageSections } from "@galung/ui";
import { getPublishedArticles } from "../content";
import { SiteFrame } from "../site-frame";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Artikel | Galung", description: "Artikel dan pengetahuan dari Galung." };
export default async function ArticlesPage() {
  const articles = await getPublishedArticles("id");
  return <SiteFrame locale="id"><section className="page-section"><p className="page-eyebrow">JURNAL GALUNG</p><h1>Artikel</h1><PageSections sections={[{ type: "article-listing", data: { heading: "Artikel terbaru", count: 24 } }]} articles={articles} /></section></SiteFrame>;
}
