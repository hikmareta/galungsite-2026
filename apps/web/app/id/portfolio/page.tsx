import { PortfolioPage } from "../../public-pages/portfolio-page";

export const dynamic = "force-dynamic";

export default function IndonesianPortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  return <PortfolioPage params={Promise.resolve({ locale: "id" })} searchParams={searchParams} />;
}
