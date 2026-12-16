import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageSections } from "@galung/ui";
import { SiteFrame } from "./site-frame";
import { getPublishedArticles, getPublishedHomePage } from "./public-content";
import { localizedMetadata, localizedPath } from "./seo";
import { StructuredData } from "./structured-data";

export async function homeMetadata(locale: "id" | "en"): Promise<Metadata> {
  try {
    const [home, pairedHome] = await Promise.all([
      getPublishedHomePage(locale),
      getPublishedHomePage(locale === "id" ? "en" : "id"),
    ]);
    if (!home && locale === "en") {
      return localizedMetadata({
        locale,
        title: "Page not found | Galung",
        description: "This page is not available in English yet.",
        path: "/",
        alternates: { id: "/" },
        noIndex: true,
      });
    }
    const pair = pairedHome?.isPublished
      ? { [locale === "id" ? "en" : "id"]: localizedPath(locale === "id" ? "en" : "id") }
      : undefined;
    return localizedMetadata({
      locale,
      title: home?.seoTitle || home?.title || (locale === "id" ? "Galung" : "Galung"),
      description:
        home?.seoDescription ||
        home?.description ||
        (locale === "id"
          ? "Platform musik visual untuk ensemble angklung yang inklusif."
          : "A visual music platform for inclusive Angklung ensembles."),
      path: "/",
      alternates: pair,
    });
  } catch {
    return localizedMetadata({
      locale,
      title: "Galung — Music Beyond Sound",
      description:
        locale === "id"
          ? "Platform musik visual untuk ensemble angklung."
          : "A visual music platform for Angklung ensembles.",
      path: "/",
      alternates: locale === "id" ? { en: "/en" } : { id: "/" },
    });
  }
}

export async function HomePage({ locale }: { locale: "id" | "en" }) {
  let sections: unknown[] = [];
  let lookupFailed = false;
  let page: Awaited<ReturnType<typeof getPublishedHomePage>> = null;
  try {
    page = await getPublishedHomePage(locale);
    if (Array.isArray(page?.sections)) {
      sections = page.sections.filter(
        (section) =>
          !(
            section &&
            typeof section === "object" &&
            "type" in section &&
            section.type === "team-profile"
          ),
      );
    }
  } catch {
    lookupFailed = true;
    console.error("[Galung web] Published home lookup failed.");
  }
  if (locale === "en" && !page && !lookupFailed) notFound();
  const articles = await getPublishedArticles(locale);
  return (
    <SiteFrame locale={locale} currentPath={localizedPath(locale)}>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Galung",
          url: "https://galung.id",
          description:
            locale === "id"
              ? "Platform musik visual untuk ensemble angklung."
              : "A visual music platform for Angklung ensembles.",
        }}
      />
      <PageSections
        sections={sections}
        className="homepage-sections"
        articles={articles}
        articleBaseUrl={locale === "en" ? "/en" : ""}
      />
    </SiteFrame>
  );
}
