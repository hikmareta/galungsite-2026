import { ProductsPage } from "../../public-pages/products-page";

export const dynamic = "force-dynamic";

export default function EnglishProductsPage() {
  return <ProductsPage params={Promise.resolve({ locale: "en" })} />;
}
