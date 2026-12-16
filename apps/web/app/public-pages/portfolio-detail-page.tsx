import Image from "next/image";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { db } from "@galung/database";
import { SiteFrame } from "../site-frame";
import { localizedMetadata, localizedPath } from "../seo";
import { BreadcrumbStructuredData, StructuredData } from "../structured-data";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; slug: string }> };

async function findProject(locale: "id" | "en", slug: string) {
  try {
    return await db.portfolioTranslation.findFirst({
      where: { locale, slug, isPublished: true, project: { status: "PUBLISHED" } },
      include: {
        project: {
          include: {
            translations: { select: { locale: true, slug: true } },
            coverImage: { select: { url: true, altText: true, caption: true } },
            gallery: {
              orderBy: { sortOrder: "asc" },
              include: { media: { select: { url: true, altText: true, caption: true } } },
            },
          },
        },
      },
    });
  } catch {
    console.error("[Galung web] Portfolio detail lookup failed.");
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (locale !== "id" && locale !== "en") return { title: "Portfolio | Galung" };
  const translation = await findProject(locale, slug);
  if (!translation) return { title: "Portfolio | Galung" };
  const paired = translation.project.translations.find((item) => item.locale !== locale);
  return localizedMetadata({
    locale,
    title: translation.seoTitle || translation.title,
    description: translation.seoDescription || translation.excerpt,
    path: `/portfolio/${encodeURIComponent(slug)}`,
    alternates: paired
      ? {
          [paired.locale]: localizedPath(
            paired.locale,
            `/portfolio/${encodeURIComponent(paired.slug)}`,
          ),
        }
      : undefined,
    image: translation.project.coverImage?.url,
  });
}

export async function PortfolioDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  if (locale !== "id" && locale !== "en") notFound();
  const translation = await findProject(locale, slug);
  if (!translation) notFound();
  const project = translation.project;
  const isId = locale === "id";
  const images = [
    ...(project.coverImage?.url
      ? [
          {
            url: project.coverImage.url,
            alt: project.coverImage.altText ?? "",
            caption: project.coverImage.caption ?? "",
          },
        ]
      : []),
    ...project.gallery.flatMap((item) =>
      item.media.url
        ? [
            {
              url: item.media.url,
              alt: item.altText ?? item.media.altText ?? "",
              caption: item.caption ?? item.media.caption ?? "",
            },
          ]
        : [],
    ),
  ];
  const path = localizedPath(locale, `/portfolio/${encodeURIComponent(slug)}`);
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <SiteFrame locale={locale} currentPath={path}>
      <article className="portfolio-detail">
        <BreadcrumbStructuredData
          nonce={nonce}
          items={[
            { name: "Galung", url: "https://galung.id" },
            {
              name: "Portfolio",
              url: `https://galung.id${localizedPath(locale, "/portfolio")}`,
            },
            { name: translation.title, url: `https://galung.id${path}` },
          ]}
        />
        <StructuredData
          nonce={nonce}
          data={{
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name: translation.title,
            description: translation.description || translation.excerpt || undefined,
            url: `https://galung.id${path}`,
          }}
        />
        <section className="page-section portfolio-detail-hero">
          <nav className="article-breadcrumb" aria-label="Breadcrumb">
            <a href={localizedPath(locale, "/portfolio")}>{isId ? "Portfolio" : "Portfolio"}</a>
            <span aria-hidden="true">/</span>
            <span>{translation.title}</span>
          </nav>
          <p className="page-eyebrow">
            {[project.category, project.year].filter(Boolean).join(" · ") ||
              (isId ? "PROJECT GALUNG" : "GALUNG PROJECT")}
          </p>
          <h1>{translation.title}</h1>
          {translation.excerpt && <p className="page-lead">{translation.excerpt}</p>}
          {project.coverImage?.url && (
            <figure className="portfolio-detail-cover">
              <Image
                src={project.coverImage.url}
                alt={project.coverImage.altText ?? ""}
                width={1600}
                height={1000}
                unoptimized={project.coverImage.url.startsWith("http")}
                sizes="(max-width: 760px) 100vw, 1200px"
                priority
              />
              {project.coverImage.caption && <figcaption>{project.coverImage.caption}</figcaption>}
            </figure>
          )}
        </section>
        {translation.description && (
          <section className="page-section portfolio-detail-copy">
            <p>{translation.description}</p>
          </section>
        )}
        {images.length > 0 && (
          <section className="page-section portfolio-detail-gallery">
            <p className="page-eyebrow">{isId ? "GALERI" : "GALLERY"}</p>
            <h2>{isId ? "Momen project" : "Project moments"}</h2>
            <div>
              {images.map((image, index) => (
                <figure key={`${image.url}-${index}`}>
                  <Image
                    src={image.url}
                    alt={image.alt}
                    width={960}
                    height={720}
                    unoptimized={image.url.startsWith("http")}
                    sizes="(max-width: 640px) 100vw, 50vw"
                  />
                  {image.caption && <figcaption>{image.caption}</figcaption>}
                </figure>
              ))}
            </div>
          </section>
        )}
      </article>
    </SiteFrame>
  );
}

export default PortfolioDetailPage;
