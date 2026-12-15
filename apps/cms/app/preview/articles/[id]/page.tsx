/* eslint-disable @next/next/no-img-element -- Featured image URLs are provided by the configured object storage at runtime. */
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { readArticleHtml } from "../../../../lib/article-content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Preview artikel | Galung CMS",
  robots: { index: false, follow: false, noarchive: true },
};
export default async function ArticlePreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ locale?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "content.read")) redirect("/dashboard");
  const { id } = await params;
  const requestedLocale = (await searchParams).locale;
  const article = await db.post.findUnique({
    where: { id },
    include: {
      translations: true,
      author: { select: { name: true } },
      featuredImage: { select: { url: true, altText: true } },
      categories: { include: { category: true } },
      tags: { include: { tag: true } },
    },
  });
  if (!article) notFound();
  const translation =
    article.translations.find(({ locale }) => locale === requestedLocale) ??
    article.translations.find(({ locale }) => locale === "id") ??
    article.translations[0];
  if (!translation) notFound();
  return (
    <main className="article-preview">
      <div className="preview-bar">
        <span>
          Preview artikel · {article.status} ·{" "}
          {translation.locale === "id" ? "Indonesia" : "English"}
        </span>
        <div>
          {article.translations.map(({ locale }) => (
            <a key={locale} href={`/preview/articles/${article.id}?locale=${locale}`}>
              {locale === "id" ? "ID" : "EN"}
            </a>
          ))}{" "}
          <a href="/articles">Kembali ke CMS</a>
        </div>
      </div>
      <article>
        <p className="eyebrow">
          {article.categories.map(({ category }) => category.name).join(" · ") || "ARTIKEL GALUNG"}
        </p>
        <h1>{translation.title}</h1>
        {translation.excerpt && <p className="article-preview-lead">{translation.excerpt}</p>}
        {article.featuredImage?.url && (
          <figure>
            <img src={article.featuredImage.url} alt={article.featuredImage.altText ?? ""} />
          </figure>
        )}
        <div
          className="rich-rendered"
          dangerouslySetInnerHTML={{ __html: readArticleHtml(translation.body) }}
        />
        <footer>
          <span>Oleh {article.author.name}</span>
          <div>
            {article.tags.map(({ tag }) => (
              <span className="tag-chip" key={tag.id}>
                {tag.name}
              </span>
            ))}
          </div>
        </footer>
      </article>
    </main>
  );
}
