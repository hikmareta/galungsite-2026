import type { Metadata } from "next";
import { LocalizedArticlesPage } from "../../public-pages/articles-page";
import { localizedMetadata } from "../../seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = localizedMetadata({
  locale: "en",
  title: "Articles | Galung",
  description: "Stories, guides, and knowledge from Galung.",
  path: "/articles",
  alternates: { id: "/articles" },
});

export default function EnglishArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; tag?: string; q?: string; page?: string }>;
}) {
  return (
    <LocalizedArticlesPage
      params={Promise.resolve({ locale: "en" })}
      searchParams={searchParams}
    />
  );
}
