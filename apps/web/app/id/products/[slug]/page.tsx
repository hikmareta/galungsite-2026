import { ProductDetailPage } from "../../../public-pages/product-detail-page";

export const dynamic = "force-dynamic";

export default function IndonesianProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <ProductDetailPage params={params.then(({ slug }) => ({ locale: "id", slug }))} />;
}
