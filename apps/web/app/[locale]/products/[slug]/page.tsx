import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@galung/database";
import { SiteFrame } from "../../../site-frame";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; slug: string }> };

async function getProduct(locale: "id" | "en", slug: string) {
  try {
    return await db.productTranslation.findFirst({
      where: { locale, slug, product: { status: "PUBLISHED" } },
      include: {
        product: {
          include: {
            featuredImage: { select: { url: true, altText: true } },
            translations: { where: { locale } },
            releases: {
              where: { locale, isPublished: true },
              orderBy: { releasedAt: "desc" },
              select: { platform: true, version: true, releasedAt: true },
            },
          },
        },
      },
    });
  } catch {
    console.error("[Galung web] Product detail lookup failed.");
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (locale !== "id" && locale !== "en") return { title: "Product | Galung" };
  const product = await getProduct(locale, slug);
  if (!product) return { title: "Product | Galung" };
  return {
    title: product.seoTitle || product.title,
    description: product.seoDescription || product.description || undefined,
    alternates: { canonical: `/${locale}/products/${encodeURIComponent(slug)}` },
    openGraph: {
      title: product.seoTitle || product.title,
      description: product.seoDescription || product.description || undefined,
      type: "website",
    },
  };
}

function stringList(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
}

export default async function ProductDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  if (locale !== "id" && locale !== "en") notFound();
  const product = await getProduct(locale, slug);
  if (!product) notFound();
  const isId = locale === "id";
  const features = stringList(product.features);
  const steps = stringList(product.howItWorks);
  const useCases = stringList(product.useCases);
  const releases = product.product.releases;
  return (
    <SiteFrame locale={locale} currentPath={`/${locale}/products/${encodeURIComponent(slug)}`}>
      <article>
        <section className="page-section product-detail-hero">
          <div>
            <p className="page-eyebrow">
              {product.tagline || (isId ? "PRODUK GALUNG" : "GALUNG PRODUCT")}
            </p>
            <h1>{product.title}</h1>
            {product.description && <p className="page-lead">{product.description}</p>}
            {releases.length > 0 && (
              <a className="ui-button ui-button-primary" href={`/${locale}/download`}>
                {isId ? "Lihat download" : "View downloads"} <span aria-hidden="true">↓</span>
              </a>
            )}
          </div>
          {product.product.featuredImage?.url && (
            <Image
              src={product.product.featuredImage.url}
              alt={product.product.featuredImage.altText ?? ""}
              width={1448}
              height={1086}
              priority
              unoptimized={product.product.featuredImage.url.startsWith("http")}
              sizes="(max-width: 900px) 100vw, 50vw"
            />
          )}
        </section>
        {features.length > 0 && (
          <section className="page-section product-detail-section">
            <p className="page-eyebrow">{isId ? "FITUR" : "FEATURES"}</p>
            <h2>
              {isId ? "Dirancang untuk bermain bersama" : "Designed for making music together"}
            </h2>
            <div className="product-feature-grid">
              {features.map((feature, index) => (
                <article className="product-feature-card" key={`${feature}-${index}`}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <p>{feature}</p>
                </article>
              ))}
            </div>
          </section>
        )}
        {steps.length > 0 && (
          <section className="page-section product-steps-section">
            <p className="page-eyebrow">{isId ? "CARA KERJA" : "HOW IT WORKS"}</p>
            <h2>{isId ? "Mulai dari isyarat visual" : "Start with visual cues"}</h2>
            <ol>
              {steps.map((step, index) => (
                <li key={`${step}-${index}`}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {step}
                </li>
              ))}
            </ol>
          </section>
        )}
        {useCases.length > 0 && (
          <section className="page-section product-use-cases">
            <p className="page-eyebrow">{isId ? "UNTUK SIAPA" : "USE CASES"}</p>
            <h2>{isId ? "Banyak cara untuk berpartisipasi" : "Many ways to participate"}</h2>
            <ul>
              {useCases.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        )}
        {releases.length > 0 && (
          <section className="page-section product-release-summary">
            <h2>{isId ? "Tersedia untuk diunduh" : "Available to download"}</h2>
            {releases.map((release) => (
              <p key={`${release.platform}-${release.version}`}>
                {release.platform} · {release.version}
                {release.releasedAt
                  ? ` · ${release.releasedAt.toLocaleDateString(isId ? "id-ID" : "en-US")}`
                  : ""}
              </p>
            ))}
            <a className="ui-button ui-button-primary" href={`/${locale}/download`}>
              {isId ? "Lihat persyaratan sistem" : "View system requirements"}
            </a>
          </section>
        )}
      </article>
    </SiteFrame>
  );
}
