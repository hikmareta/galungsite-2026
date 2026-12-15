import { ProductsPage } from "../../public-pages/products-page";

export const dynamic = "force-dynamic";

export default function IndonesianProductsPage() {
  return <ProductsPage params={Promise.resolve({ locale: "id" })} />;
}
