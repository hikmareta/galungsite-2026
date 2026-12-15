import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@galung/database";
import { SiteFrame } from "../../site-frame";

export const dynamic = "force-dynamic";
export default async function LocalizedArticlesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; tag?: string; q?: string; page?: string }>;
}) {
  const { locale: requestedLocale } = await params;
  if (requestedLocale !== "id" && requestedLocale !== "en") notFound();
  const locale: "id" | "en" = requestedLocale;
  const filters = await searchParams;
  const categorySlug = typeof filters.category === "string" ? filters.category : undefined;
  const tagSlug = typeof filters.tag === "string" ? filters.tag : undefined;
  const query = typeof filters.q === "string" ? filters.q.trim().slice(0, 120) : "";
  const page = Math.max(1, Number.parseInt(String(filters.page ?? "1"), 10) || 1);
  const where = {
    status: "PUBLISHED" as const,
    translations: {
      some: {
        locale,
        ...(query
          ? {
              OR: [
                { title: { contains: query, mode: "insensitive" as const } },
                { excerpt: { contains: query, mode: "insensitive" as const } },
              ],
            }
          : {}),
      },
    },
    ...(categorySlug ? { categories: { some: { category: { slug: categorySlug } } } } : {}),
    ...(tagSlug ? { tags: { some: { tag: { slug: tagSlug } } } } : {}),
  };
  const pageSize = 12;
  type Category = { id: string; name: string; slug: string };
  type ArticleRow = {
    id: string;
    translations: Array<{ id: string; title: string; slug: string; excerpt: string | null }>;
    categories: Array<{ category: Category }>;
    tags: Array<{ tag: Category }>;
    featuredImage: { url: string | null; altText: string | null } | null;
  };
  let total = 0;
  let articles: ArticleRow[] = [];
  let categories: Category[] = [];
  let tags: Category[] = [];
  try {
    [total, articles, categories, tags] = await Promise.all([
      db.post.count({ where }),
      db.post.findMany({
        where,
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          translations: { where: { locale } },
          categories: { include: { category: true } },
          tags: { include: { tag: true } },
          featuredImage: { select: { url: true, altText: true } },
        },
      }),
      db.category.findMany({
        where: {
          posts: { some: { post: { status: "PUBLISHED", translations: { some: { locale } } } } },
        },
        orderBy: { name: "asc" },
      }),
      db.tag.findMany({
        where: {
          posts: { some: { post: { status: "PUBLISHED", translations: { some: { locale } } } } },
        },
        orderBy: { name: "asc" },
      }),
    ]);
  } catch {
    console.error("[Galung web] Published article listing lookup failed.");
  }
  const cards = articles.flatMap((post) =>
    post.translations[0]
      ? [
          {
            ...post.translations[0],
            image: post.featuredImage?.url ?? null,
            imageAlt: post.featuredImage?.altText ?? "",
            categories: post.categories.map(({ category }) => category),
            tags: post.tags.map(({ tag }) => tag),
          },
        ]
      : [],
  );
  const base = `/${locale}/articles`;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const pageHref = (nextPage: number) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (categorySlug) params.set("category", categorySlug);
    if (tagSlug) params.set("tag", tagSlug);
    if (nextPage > 1) params.set("page", String(nextPage));
    return `${base}${params.size ? `?${params.toString()}` : ""}`;
  };
  return (
    <SiteFrame locale={locale} currentPath={`/${locale}/articles`}>
      <section className="page-section article-index">
        <p className="page-eyebrow">{locale === "id" ? "JURNAL GALUNG" : "GALUNG JOURNAL"}</p>
        <h1>{locale === "id" ? "Artikel" : "Articles"}</h1>
        <p className="page-lead">
          {locale === "id"
            ? "Cerita, panduan, dan pengetahuan dari Galung."
            : "Stories, guides, and knowledge from Galung."}
        </p>
        <form className="article-search-form" action={base} method="get">
          <label className="field-control">
            {locale === "id" ? "Cari artikel" : "Search articles"}
            <input
              name="q"
              defaultValue={query}
              maxLength={120}
              placeholder={locale === "id" ? "Judul atau ringkasan" : "Title or summary"}
            />
          </label>
          <button className="ui-button ui-button-secondary" type="submit">
            {locale === "id" ? "Cari" : "Search"}
          </button>
        </form>
        <nav
          className="article-filters"
          aria-label={locale === "id" ? "Filter artikel" : "Article filters"}
        >
          <a href={base}>{locale === "id" ? "Semua" : "All"}</a>
          {categories.map((category) => (
            <a key={category.id} href={`${base}?category=${encodeURIComponent(category.slug)}`}>
              {category.name}
            </a>
          ))}
          {tags.map((tag) => (
            <a key={tag.id} href={`${base}?tag=${encodeURIComponent(tag.slug)}`}>
              #{tag.name}
            </a>
          ))}
        </nav>
        <div className="article-card-grid">
          {cards.map((article, index) => (
            <article
              className={`article-card ${index === 0 && page === 1 ? "article-card-featured" : ""}`}
              key={article.id}
            >
              {article.image && (
                <Image
                  src={article.image}
                  alt={article.imageAlt}
                  width={960}
                  height={640}
                  unoptimized={article.image.startsWith("http")}
                  sizes="(max-width: 620px) 100vw, 33vw"
                />
              )}
              <div className="article-card-taxonomy">
                {article.categories.map((category) => (
                  <a
                    key={category.id}
                    href={`${base}?category=${encodeURIComponent(category.slug)}`}
                  >
                    {category.name}
                  </a>
                ))}
              </div>
              <h2>
                <a href={`${base}/${encodeURIComponent(article.slug)}`}>{article.title}</a>
              </h2>
              {article.excerpt && <p>{article.excerpt}</p>}
              <div className="article-card-taxonomy">
                {article.tags.map((tag) => (
                  <a key={tag.id} href={`${base}?tag=${encodeURIComponent(tag.slug)}`}>
                    #{tag.name}
                  </a>
                ))}
              </div>
            </article>
          ))}
        </div>
        {!cards.length && (
          <p className="empty-state">
            {locale === "id"
              ? "Belum ada artikel pada filter ini."
              : "No articles match this filter."}
          </p>
        )}
        {pageCount > 1 && (
          <nav
            className="pagination"
            aria-label={locale === "id" ? "Halaman artikel" : "Article pages"}
          >
            {page > 1 && (
              <a href={pageHref(page - 1)} rel="prev">
                {locale === "id" ? "Sebelumnya" : "Previous"}
              </a>
            )}
            <span>
              {locale === "id"
                ? `Halaman ${page} dari ${pageCount}`
                : `Page ${page} of ${pageCount}`}
            </span>
            {page < pageCount && (
              <a href={pageHref(page + 1)} rel="next">
                {locale === "id" ? "Berikutnya" : "Next"}
              </a>
            )}
          </nav>
        )}
      </section>
    </SiteFrame>
  );
}
