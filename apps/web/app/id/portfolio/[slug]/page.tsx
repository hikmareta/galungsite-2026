import { PortfolioDetailPage } from "../../../public-pages/portfolio-detail-page";

export const dynamic = "force-dynamic";

export default function IndonesianPortfolioDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <PortfolioDetailPage params={params.then(({ slug }) => ({ locale: "id", slug }))} />;
}
