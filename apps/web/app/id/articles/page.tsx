import type { Metadata } from "next";
import { LocalizedArticlesPage } from "../../public-pages/articles-page";
import { localizedMetadata } from "../../seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = localizedMetadata({
  locale: "id",
  title: "Artikel | Galung",
  description: "Cerita, panduan, dan pengetahuan dari Galung.",
  path: "/articles",
  alternates: { en: "/en/articles" },
});

export default function IndonesianArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; tag?: string; q?: string; page?: string }>;
}) {
  return (
    <LocalizedArticlesPage
      params={Promise.resolve({ locale: "id" })}
      searchParams={searchParams}
    />
  );
}
