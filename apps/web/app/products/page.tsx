import type { Metadata } from "next";
import { ProductsPage } from "../public-pages/products-page";
import { localizedMetadata } from "../seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = localizedMetadata({
  locale: "id",
  title: "Produk Galung | Galung",
  description: "Alat yang membantu semua orang mempelajari dan memainkan musik bersama.",
  path: "/products",
  alternates: { en: "/en/products" },
});

export default function DefaultProductsPage() {
  return <ProductsPage params={Promise.resolve({ locale: "id" })} />;
}
