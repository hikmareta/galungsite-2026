/* eslint-disable @next/next/no-img-element -- Featured image URLs use the configured object storage domain. */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@galung/database";
import { SiteFrame } from "../../site-frame";
import sanitizeHtml from "sanitize-html";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
async function getArticle(slug: string) {
  try {
    return await db.postTranslation.findFirst({
      where: { slug, locale: "id", post: { status: "PUBLISHED" } },
      include: {
        post: {
          include: {
            author: { select: { name: true } },
            featuredImage: true,
            categories: { include: { category: true } },
            tags: { include: { tag: true } },
            relatedTo: {
              where: { status: "PUBLISHED" },
              include: { translations: { where: { locale: "id" } } },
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
  const { slug } = await params;
  const article = await getArticle(slug);
  return article
    ? {
        title: article.seoTitle || article.title,
        description: article.seoDescription || article.excerpt || undefined,
      }
    : { title: "Artikel tidak ditemukan | Galung" };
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
export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();
  return (
    <SiteFrame locale="id" currentPath={`/articles/${encodeURIComponent(slug)}`}>
      <article className="page-section article-page">
        <p className="page-eyebrow">
          {article.post.categories.map(({ category }) => category.name).join(" · ") ||
            "ARTIKEL GALUNG"}
        </p>
        <h1>{article.title}</h1>
        {article.excerpt && <p className="page-lead">{article.excerpt}</p>}
        {article.post.featuredImage?.url && (
          <figure className="article-featured">
            <img
              src={article.post.featuredImage.url}
              alt={article.post.featuredImage.altText ?? ""}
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
          <span>{article.post.publishedAt?.toLocaleDateString("id-ID")}</span>
          <div>
            {article.post.tags.map(({ tag }) => (
              <a
                className="tag-chip"
                key={tag.id}
                href={`/articles?tag=${encodeURIComponent(tag.slug)}`}
              >
                {tag.name}
              </a>
            ))}
          </div>
        </footer>
        {article.post.relatedTo.length > 0 && (
          <aside className="related-articles">
            <h2>Artikel terkait</h2>
            {article.post.relatedTo.map((post) => {
              const translated = post.translations[0];
              return translated ? (
                <a key={post.id} href={`/articles/${encodeURIComponent(translated.slug)}`}>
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
