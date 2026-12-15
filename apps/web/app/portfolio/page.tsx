import type { Metadata } from "next";
import { PortfolioPage } from "../public-pages/portfolio-page";
import { localizedMetadata } from "../seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = localizedMetadata({
  locale: "id",
  title: "Portfolio Galung | Galung",
  description: "Cerita project dan kolaborasi yang dipublikasikan oleh tim Galung.",
  path: "/portfolio",
  alternates: { en: "/en/portfolio" },
});

export default function DefaultPortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  return <PortfolioPage params={Promise.resolve({ locale: "id" })} searchParams={searchParams} />;
}
