import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { ArticlesPanel } from "./articles-panel";
import { readArticleHtml } from "../../lib/article-content";

export const dynamic = "force-dynamic";

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "content.read")) redirect("/dashboard");
  const filters = await searchParams;
  const query = typeof filters.q === "string" ? filters.q.trim().slice(0, 120) : "";
  const page = Math.max(1, Number.parseInt(filters.page ?? "1", 10) || 1);
  const pageSize = 20;
  const where = query
    ? {
        translations: {
          some: {
            OR: [
              { title: { contains: query, mode: "insensitive" as const } },
              { slug: { contains: query, mode: "insensitive" as const } },
              { excerpt: { contains: query, mode: "insensitive" as const } },
            ],
          },
        },
      }
    : {};
  const [total, articles, categories, tags, media] = await Promise.all([
    db.post.count({ where }),
    db.post.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        translations: true,
        author: { select: { id: true, name: true } },
        categories: { include: { category: true } },
        tags: { include: { tag: true } },
        featuredImage: { select: { id: true, url: true, filename: true, altText: true } },
        relatedTo: {
          select: { id: true, translations: { select: { title: true, locale: true } } },
        },
      },
    }),
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.tag.findMany({ orderBy: { name: "asc" } }),
    db.media.findMany({
      where: {
        deletedAt: null,
        mimeType: { startsWith: "image/" },
        bucket: process.env.SUPABASE_PUBLIC_MEDIA_BUCKET ?? "public-media",
      },
      orderBy: { createdAt: "desc" },
      select: { id: true, filename: true, url: true, altText: true },
    }),
  ]);
  return (
    <CmsShell user={user} title="Artikel" breadcrumb="Artikel">
      <p className="eyebrow">EDITORIAL STUDIO</p>
      <h1>Artikel</h1>
      <p className="muted">Tulis, tinjau, dan publikasikan cerita Galung.</p>
      <form className="cms-content-search" action="/articles" method="get">
        <label>
          Cari artikel
          <input
            name="q"
            defaultValue={query}
            maxLength={120}
            placeholder="Judul, slug, atau ringkasan"
          />
        </label>
        <button className="button button-secondary" type="submit">
          Cari
        </button>
        {query && <a href="/articles">Hapus filter</a>}
      </form>
      <ArticlesPanel
        initialArticles={JSON.parse(
          JSON.stringify(
            articles.map((article) => ({
              ...article,
              translations: article.translations.map((translation) => ({
                ...translation,
                body: { html: readArticleHtml(translation.body) },
              })),
            })),
          ),
        )}
        categories={categories}
        tags={tags}
        media={media}
        canCreate={hasPermission(user, "content.create")}
        canUpdate={hasPermission(user, "content.update")}
        canDelete={hasPermission(user, "content.delete")}
        canPublish={hasPermission(user, "content.publish")}
      />
      {total > pageSize && (
        <nav className="pagination" aria-label="Halaman artikel">
          {page > 1 && (
            <a
              href={`/articles?${new URLSearchParams({ ...(query ? { q: query } : {}), page: String(page - 1) })}`}
            >
              Sebelumnya
            </a>
          )}
          <span>
            Halaman {page} dari {Math.ceil(total / pageSize)}
          </span>
          {page < Math.ceil(total / pageSize) && (
            <a
              href={`/articles?${new URLSearchParams({ ...(query ? { q: query } : {}), page: String(page + 1) })}`}
            >
              Berikutnya
            </a>
          )}
        </nav>
      )}
    </CmsShell>
  );
}
