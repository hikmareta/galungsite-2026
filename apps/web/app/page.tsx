import { AnnouncementPage, PageSections } from "@galung/ui";
import { db } from "@galung/database";
import { SiteFrame } from "./site-frame";
import { getPublishedArticles } from "./content";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const page = await db.page.findFirst({ where: { key: "home", status: "PUBLISHED", translations: { some: { locale: "id" } } }, include: { translations: { where: { locale: "id" } } } });
  if (!page?.translations[0]) return <AnnouncementPage contactEmail={process.env.NEXT_PUBLIC_CONTACT_EMAIL} />;
  const articles = await getPublishedArticles("id");
  return <SiteFrame locale="id"><PageSections sections={page.translations[0].sections} articles={articles} /></SiteFrame>;
}
