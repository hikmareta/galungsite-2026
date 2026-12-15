import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@galung/database";
import { SiteFrame } from "../site-frame";
import { localizedMetadata, localizedPath } from "../seo";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 9;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (locale !== "id" && locale !== "en") return { title: "Portfolio | Galung" };
  return localizedMetadata({
    locale,
    title: locale === "id" ? "Portfolio Galung | Galung" : "Galung Portfolio | Galung",
    description:
      locale === "id"
        ? "Cerita project dan kolaborasi yang dipublikasikan oleh tim Galung."
        : "Projects and collaborations published by the Galung team.",
    path: "/portfolio",
    alternates: {
      [locale === "id" ? "en" : "id"]: localizedPath(
        locale === "id" ? "en" : "id",
        "/portfolio",
      ),
    },
  });
}

export async function PortfolioPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const { locale: requestedLocale } = await params;
  if (requestedLocale !== "id" && requestedLocale !== "en") notFound();
  const locale: "id" | "en" = requestedLocale;
  const query = await searchParams;
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 120) : "";
  const category = typeof query.category === "string" ? query.category.trim().slice(0, 120) : "";
  const requestedPage = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const where = {
    status: "PUBLISHED" as const,
    translations: {
      some: {
         locale,
         isPublished: true,
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" as const } },
                { excerpt: { contains: q, mode: "insensitive" as const } },
              ],
            }
          : {}),
      },
    },
    ...(category ? { category } : {}),
  };
  let total = 0;
  let categories: Array<{ category: string | null }> = [];
  try {
    [total, categories] = await Promise.all([
      db.portfolioProject.count({ where }),
      db.portfolioProject.findMany({
        where: { status: "PUBLISHED" },
        distinct: ["category"],
        select: { category: true },
        orderBy: { category: "asc" },
      }),
    ]);
  } catch {
    console.error("[Galung web] Portfolio filter lookup failed.");
  }
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  type PublicProject = {
    id: string;
    category: string | null;
    year: number | null;
    translations: Array<{ title: string; slug: string; excerpt: string | null }>;
    coverImage: { url: string | null; altText: string | null } | null;
  };
  let projects: PublicProject[] = [];
  try {
    projects = await db.portfolioProject.findMany({
      where,
      orderBy: [{ publishedAt: "desc" }, { year: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        category: true,
        year: true,
         translations: {
           where: { locale, isPublished: true },
           select: { title: true, slug: true, excerpt: true },
         },
        coverImage: { select: { url: true, altText: true } },
      },
    });
  } catch {
    console.error("[Galung web] Portfolio project lookup failed.");
  }
  const base = localizedPath(locale, "/portfolio");
  const queryHref = (nextPage: number, nextCategory = category) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (nextCategory) search.set("category", nextCategory);
    if (nextPage > 1) search.set("page", String(nextPage));
    return `${base}${search.size ? `?${search.toString()}` : ""}`;
  };
  const isId = locale === "id";
  return (
    <SiteFrame locale={locale} currentPath={base}>
      <section className="page-section portfolio-listing-hero">
        <p className="page-eyebrow">{isId ? "KARYA & KOLABORASI" : "WORK & COLLABORATIONS"}</p>
        <h1>{isId ? "Portfolio Galung" : "Galung Portfolio"}</h1>
        <p className="page-lead">
          {isId
            ? "Cerita project dan kolaborasi yang dipublikasikan oleh tim Galung."
            : "Projects and collaborations published by the Galung team."}
        </p>
      </section>
      <section className="page-section portfolio-listing-section">
        <form className="portfolio-filter-form" action={base} method="get">
          <label className="field-control">
            {isId ? "Cari project" : "Search projects"}
            <input
              name="q"
              defaultValue={q}
              placeholder={isId ? "Nama atau ringkasan project" : "Project name or summary"}
            />
          </label>
          <label className="field-control">
            {isId ? "Kategori" : "Category"}
            <select name="category" defaultValue={category}>
              <option value="">{isId ? "Semua kategori" : "All categories"}</option>
              {categories.flatMap((item) =>
                item.category
                  ? [
                      <option key={item.category} value={item.category}>
                        {item.category}
                      </option>,
                    ]
                  : [],
              )}
            </select>
          </label>
          <button className="ui-button ui-button-secondary" type="submit">
            {isId ? "Terapkan" : "Apply filters"}
          </button>
        </form>
        {projects.length ? (
          <div className="portfolio-public-grid">
            {projects.map((project) => {
              const translation = project.translations[0];
              if (!translation) return null;
              return (
                <article className="ui-card ui-card-article portfolio-public-card" key={project.id}>
                  {project.coverImage?.url && (
                    <Image
                      src={project.coverImage.url}
                      alt={project.coverImage.altText ?? ""}
                      width={960}
                      height={640}
                      unoptimized={project.coverImage.url.startsWith("http")}
                      sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 33vw"
                    />
                  )}
                  <div className="ui-card-body">
                    <div className="portfolio-card-meta">
                      {project.category && <span>{project.category}</span>}
                      {project.year && <span>{project.year}</span>}
                    </div>
                    <h2>
                      <Link href={`${base}/${encodeURIComponent(translation.slug)}`}>
                        {translation.title}
                      </Link>
                    </h2>
                    {translation.excerpt && <p>{translation.excerpt}</p>}
                    <Link
                      className="ui-card-action"
                      href={`${base}/${encodeURIComponent(translation.slug)}`}
                    >
                      {isId ? "Lihat project" : "View project"} ↗
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <h2>{isId ? "Belum ada project untuk ditampilkan" : "No projects to show yet"}</h2>
            <p>
              {q || category
                ? isId
                  ? "Coba ubah pencarian atau filter kategori."
                  : "Try changing the search or category filter."
                : isId
                  ? "Project portfolio akan tampil setelah diterbitkan melalui CMS."
                  : "Portfolio projects appear here after they are published in the CMS."}
            </p>
          </div>
        )}
        {pageCount > 1 && (
          <nav className="pagination" aria-label={isId ? "Halaman portfolio" : "Portfolio pages"}>
            {page > 1 && (
              <Link href={queryHref(page - 1)} rel="prev">
                {isId ? "Sebelumnya" : "Previous"}
              </Link>
            )}
            <span>
              {isId ? `Halaman ${page} dari ${pageCount}` : `Page ${page} of ${pageCount}`}
            </span>
            {page < pageCount && (
              <Link href={queryHref(page + 1)} rel="next">
                {isId ? "Berikutnya" : "Next"}
              </Link>
            )}
          </nav>
        )}
      </section>
    </SiteFrame>
  );
}

export default PortfolioPage;
