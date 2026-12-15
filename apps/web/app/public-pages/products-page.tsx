import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@galung/database";
import { SiteFrame } from "../site-frame";
import { localizedMetadata, localizedPath } from "../seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (locale !== "id" && locale !== "en") return { title: "Products | Galung" };
  return localizedMetadata({
    locale,
    title: locale === "id" ? "Produk Galung | Galung" : "Galung Products | Galung",
    description:
      locale === "id"
        ? "Alat yang membantu semua orang mempelajari dan memainkan musik bersama."
        : "Tools that help everyone learn and play music together.",
    path: "/products",
    alternates: {
      [locale === "id" ? "en" : "id"]: localizedPath(locale === "id" ? "en" : "id", "/products"),
    },
  });
}

export async function ProductsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "id" && locale !== "en") notFound();
  const isId = locale === "id";
  type PublicProduct = {
    id: string;
    key: string;
    translations: Array<{
      title: string;
      slug: string;
      tagline: string | null;
      description: string | null;
      features: unknown;
    }>;
    featuredImage: { url: string | null; altText: string | null } | null;
  };
  let products: PublicProduct[] = [];
  try {
    products = await db.product.findMany({
      where: {
        status: "PUBLISHED",
        translations: { some: { locale, isPublished: true } },
      },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        key: true,
        translations: {
          where: { locale, isPublished: true },
          select: { title: true, slug: true, tagline: true, description: true, features: true },
        },
        featuredImage: { select: { url: true, altText: true } },
      },
    });
  } catch {
    console.error("[Galung web] Product listing lookup failed.");
  }
  return (
    <SiteFrame locale={locale} currentPath={localizedPath(locale, "/products")}>
      <section className="page-section products-index-hero">
        <p className="page-eyebrow">{isId ? "PLATFORM MUSIK VISUAL" : "VISUAL MUSIC PLATFORM"}</p>
        <h1>{isId ? "Produk Galung" : "Galung Products"}</h1>
        <p className="page-lead">
          {isId
            ? "Alat yang membantu semua orang mempelajari dan memainkan musik bersama."
            : "Tools that help everyone learn and play music together."}
        </p>
      </section>
      <section className="page-section product-listing-section">
        {products.length ? (
          <div className="product-listing-grid">
            {products.map((product) => {
              const translation = product.translations[0];
              if (!translation) return null;
              const features = Array.isArray(translation.features)
                ? translation.features.filter((item): item is string => typeof item === "string")
                : [];
              return (
                <article className="product-public-card" key={product.id}>
                  {product.featuredImage?.url && (
                    <Image
                      src={product.featuredImage.url}
                      alt={product.featuredImage.altText ?? ""}
                      width={1200}
                      height={900}
                      unoptimized={product.featuredImage.url.startsWith("http")}
                      sizes="(max-width: 700px) 100vw, 50vw"
                    />
                  )}
                  <div className="product-public-card-content">
                    {translation.tagline && <p className="page-eyebrow">{translation.tagline}</p>}
                    <h2>
                      <Link
                        href={localizedPath(
                          locale,
                          `/products/${encodeURIComponent(translation.slug)}`,
                        )}
                      >
                        {translation.title}
                      </Link>
                    </h2>
                    {translation.description && <p>{translation.description}</p>}
                    {features.length > 0 && (
                      <ul>
                        {features.slice(0, 4).map((feature) => (
                          <li key={feature}>{feature}</li>
                        ))}
                      </ul>
                    )}
                    <Link
                      className="ui-button ui-button-secondary"
                      href={localizedPath(
                        locale,
                        `/products/${encodeURIComponent(translation.slug)}`,
                      )}
                    >
                      {isId ? "Pelajari produk" : "Explore product"}{" "}
                      <span aria-hidden="true">↗</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <h2>
              {isId ? "Informasi produk sedang disiapkan" : "Product information is being prepared"}
            </h2>
            <p>
              {isId
                ? "Belum ada produk yang dipublikasikan melalui CMS."
                : "No products have been published through the CMS yet."}
            </p>
          </div>
        )}
      </section>
    </SiteFrame>
  );
}

export default ProductsPage;
