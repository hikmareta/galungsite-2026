import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@galung/database";
import { SiteFrame } from "../../../site-frame";
import sanitizeHtml from "sanitize-html";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; slug: string }> };
async function getArticle(locale: "id" | "en", slug: string) {
  try {
    return await db.postTranslation.findFirst({
      where: { slug, locale, post: { status: "PUBLISHED" } },
      include: {
        post: {
          include: {
            author: { select: { name: true } },
            featuredImage: true,
            categories: { include: { category: true } },
            tags: { include: { tag: true } },
            relatedTo: {
              where: { status: "PUBLISHED" },
              include: { translations: { where: { locale } } },
            },
          },
        },
      },
    });
  } catch {
    return null;
  }
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (locale !== "id" && locale !== "en") return { title: "Article not found | Galung" };
  const article = await getArticle(locale, slug);
  return article
    ? {
        title: article.seoTitle || article.title,
        description: article.seoDescription || article.excerpt || undefined,
      }
    : { title: "Article not found | Galung" };
}
function articleHtml(body: unknown) {
  const html =
    typeof body === "string"
      ? body
      : body && typeof body === "object" && "html" in body && typeof body.html === "string"
        ? body.html
        : "";
  return sanitizeHtml(html, {
    allowedTags: [
      ...sanitizeHtml.defaults.allowedTags,
      "img",
      "figure",
      "figcaption",
      "h1",
      "h2",
      "h3",
    ],
    allowedAttributes: {
      a: ["href", "name", "target", "rel"],
      img: ["src", "alt", "title", "width", "height"],
      "*": ["class"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["http", "https"] },
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer", target: "_blank" }),
    },
  });
}
export default async function LocalizedArticlePage({ params }: Props) {
  const { locale, slug } = await params;
  if (locale !== "id" && locale !== "en") notFound();
  const article = await getArticle(locale, slug);
  if (!article) notFound();
  return (
    <SiteFrame locale={locale} currentPath={`/${locale}/articles/${encodeURIComponent(slug)}`}>
      <article className="page-section article-page">
        <nav className="article-breadcrumb" aria-label="Breadcrumb"><a href={locale === "en" ? "/en" : "/"}>Home</a><span aria-hidden="true">/</span><a href={`/${locale}/articles`}>{locale === "en" ? "News" : "Artikel"}</a><span aria-hidden="true">/</span><span>{article.title}</span></nav>
        <p className="page-eyebrow">
          {article.post.categories.map(({ category }) => category.name).join(" · ") ||
            (locale === "id" ? "ARTIKEL GALUNG" : "GALUNG ARTICLE")}
        </p>
        <h1>{article.title}</h1>
        {article.excerpt && <p className="page-lead">{article.excerpt}</p>}
        {article.post.featuredImage?.url && (
          <figure className="article-featured">
            <Image
              src={article.post.featuredImage.url}
              alt={article.post.featuredImage.altText ?? ""}
              width={1600}
              height={1000}
              unoptimized={article.post.featuredImage.url.startsWith("http")}
              sizes="(max-width: 760px) 100vw, 760px"
            />
            {article.post.featuredImage.caption && (
              <figcaption>{article.post.featuredImage.caption}</figcaption>
            )}
          </figure>
        )}
        <div
          className="rich-rendered"
          dangerouslySetInnerHTML={{ __html: articleHtml(article.body) }}
        />
        <footer className="article-byline">
          <span>{article.post.author.name}</span>
          <span>
            {article.post.publishedAt?.toLocaleDateString(locale === "id" ? "id-ID" : "en-US")}
          </span>
          <div>
            {article.post.tags.map(({ tag }) => (
              <a
                className="tag-chip"
                key={tag.id}
                href={`/${locale}/articles?tag=${encodeURIComponent(tag.slug)}`}
              >
                {tag.name}
              </a>
            ))}
          </div>
        </footer>
        {article.post.relatedTo.length > 0 && (
          <aside className="related-articles">
            <h2>{locale === "id" ? "Artikel terkait" : "Related articles"}</h2>
            {article.post.relatedTo.map((post) => {
              const translated = post.translations[0];
              return translated ? (
                <a
                  key={post.id}
                  href={`/${locale}/articles/${encodeURIComponent(translated.slug)}`}
                >
                  {translated.title}
                </a>
              ) : null;
            })}
          </aside>
        )}
      </article>
    </SiteFrame>
  );
}
