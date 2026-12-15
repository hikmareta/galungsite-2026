import { PageSections } from "@galung/ui";
import { db } from "@galung/database";
import { SiteFrame } from "./site-frame";
import { getPublishedArticles, reportContentDatabaseUnavailable } from "./content";
import { defaultHomeSections } from "./home-content";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let sections: unknown = defaultHomeSections;
  try {
    const page = await db.page.findFirst({
      where: {
        key: "home",
        status: "PUBLISHED",
        translations: { some: { locale: "id" } },
      },
      include: { translations: { where: { locale: "id" } } },
    });
    if (page?.translations[0]) sections = page.translations[0].sections;
  } catch {
    reportContentDatabaseUnavailable("home page");
  }
  const articles = await getPublishedArticles("id");
  return (
    <SiteFrame locale="id" currentPath="/">
      <PageSections sections={sections} articles={articles} />
    </SiteFrame>
  );
}
