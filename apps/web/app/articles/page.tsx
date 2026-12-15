import { LocalizedArticlesPage } from "../public-pages/articles-page";
import type { Metadata } from "next";
import { localizedMetadata } from "../seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = localizedMetadata({
  locale: "id",
  title: "Artikel | Galung",
  description: "Cerita, panduan, dan pengetahuan dari Galung.",
  path: "/articles",
  alternates: { en: "/en/articles" },
});

export default async function DefaultArticlesRoute({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; tag?: string; q?: string; page?: string }>;
}) {
  return (
    <LocalizedArticlesPage params={Promise.resolve({ locale: "id" })} searchParams={searchParams} />
  );
}
