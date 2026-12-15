import { PortfolioPage } from "../../public-pages/portfolio-page";

export const dynamic = "force-dynamic";

export default function EnglishPortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  return <PortfolioPage params={Promise.resolve({ locale: "en" })} searchParams={searchParams} />;
}
