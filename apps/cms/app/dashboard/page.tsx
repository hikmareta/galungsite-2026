import Link from "next/link";
import Image from "next/image";
import { Icon } from "@galung/ui";
import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";

export const dynamic = "force-dynamic";

async function getDashboardData(fromDate: Date | null) {
  const [
    pages,
    articles,
    publishedPages,
    publishedArticles,
    draftPages,
    draftArticles,
    media,
    portfolioItems,
    products,
    activity,
    recentPosts,
  ] = await Promise.all([
    db.page.count(),
    db.post.count(),
    db.page.count({ where: { status: "PUBLISHED" } }),
    db.post.count({ where: { status: "PUBLISHED" } }),
    db.page.count({ where: { status: "DRAFT" } }),
    db.post.count({ where: { status: "DRAFT" } }),
    db.media.count({ where: { deletedAt: null } }),
    db.portfolioProject.count(),
    db.product.count(),
    db.auditLog.findMany({
      where: fromDate ? { createdAt: { gte: fromDate } } : {},
      take: 6,
      orderBy: { createdAt: "desc" },
      include: { user: true },
    }),
    db.post.findMany({
      where: { status: "PUBLISHED", ...(fromDate ? { publishedAt: { gte: fromDate } } : {}) },
      take: 5,
      orderBy: { publishedAt: "desc" },
      include: {
        translations: { where: { locale: "id" } },
        featuredImage: { select: { url: true, altText: true } },
      },
    }),
  ]);
  return {
    pages,
    articles,
    publishedPages,
    publishedArticles,
    draftPages,
    draftArticles,
    media,
    portfolioItems,
    products,
    activity,
    recentPosts,
  };
}

function getRangeStart(days: number | null) {
  return days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "content.read")) redirect("/account");
  const filters = await searchParams;
  const range = ["7d", "30d", "90d", "all"].includes(filters.range ?? "") ? filters.range! : "30d";
  const days = range === "all" ? null : Number.parseInt(range, 10);
  const fromDate = getRangeStart(days);

  let dashboardData: Awaited<ReturnType<typeof getDashboardData>> | null = null;
  try {
    dashboardData = await getDashboardData(fromDate);
  } catch (error) {
    console.error("[Galung CMS] Dashboard data query failed.", error);
  }

  if (!dashboardData) {
    return (
      <CmsShell user={user} title="Dashboard" breadcrumb="Overview">
        <section className="panel empty-state">
          <p className="eyebrow">DASHBOARD</p>
          <h1>Data dashboard belum tersedia</h1>
          <p className="muted">
            Kami tidak dapat memuat ringkasan saat ini. Konten tetap dapat dikelola melalui navigasi
            di samping. Detail teknis telah dicatat di server.
          </p>
        </section>
      </CmsShell>
    );
  }

  const {
    pages,
    articles,
    publishedPages,
    publishedArticles,
    draftPages,
    draftArticles,
    media,
    portfolioItems,
    products,
    activity,
    recentPosts,
  } = dashboardData;

  return (
    <CmsShell user={user} title="Dashboard" breadcrumb="Overview">
      <div className="welcome-row">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Selamat datang, {user.name.split(" ")[0]}</h1>
          <p className="muted">Pantau konten dan aktivitas Galung dari satu tempat.</p>
        </div>
        <form className="dashboard-range-filter" action="/dashboard" method="get">
          <label htmlFor="dashboard-range">Periode aktivitas</label>
          <select id="dashboard-range" name="range" defaultValue={range}>
            <option value="7d">7 hari terakhir</option>
            <option value="30d">30 hari terakhir</option>
            <option value="90d">90 hari terakhir</option>
            <option value="all">Semua waktu</option>
          </select>
          <button className="button button-secondary" type="submit">
            Terapkan
          </button>
        </form>
        {user.permissions.includes("users.manage") || user.roles.includes("ADMIN") ? (
          <Link className="button button-primary" href="/users">
            Kelola pengguna
          </Link>
        ) : null}
      </div>
      <section className="metric-grid" aria-label="Ringkasan konten">
        {[
          { label: "Page Views", value: "—", hint: "Analytics belum terhubung", icon: "pages" },
          {
            label: "Downloads",
            value: "—",
            hint: "Event tracking belum tersedia",
            icon: "downloads",
          },
          {
            label: "News Posts",
            value: publishedArticles,
            hint: `${articles} artikel di CMS`,
            icon: "articles",
          },
          {
            label: "Portfolio Items",
            value: portfolioItems,
            hint: "Project dalam CMS",
            icon: "portfolio",
          },
        ].map(({ label, value, hint, icon }) => (
          <article className="metric-card" key={label}>
            <span className="metric-icon">
              <Icon name={icon as "pages" | "downloads" | "articles" | "portfolio"} size={18} />
            </span>
            <p>{label}</p>
            <strong>{value}</strong>
            <small>{hint}</small>
          </article>
        ))}
      </section>
      <div className="dashboard-columns">
        <section className="panel analytics-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">INSIGHTS</p>
              <h2>Website Analytics</h2>
            </div>
            <span className="badge">Belum terhubung</span>
          </div>
          <div className="analytics-empty">
            <span aria-hidden="true">⌁</span>
            <div>
              <strong>Analytics belum tersedia</strong>
              <p className="muted">
                Hubungkan sumber analytics untuk menampilkan page views dan downloads aktual.
              </p>
            </div>
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ACTIVITY</p>
              <h2>Aktivitas terakhir</h2>
            </div>
            {(user.roles.includes("ADMIN") || user.permissions.includes("audit.read")) && (
              <Link href="/activity-logs">Log aktivitas</Link>
            )}
          </div>
          {activity.length ? (
            activity.map((item) => (
              <div className="activity-row" key={item.id}>
                <span className="avatar">{(item.user?.name ?? "?")[0]}</span>
                <div>
                  <strong>{item.action}</strong>
                  <small>
                    {item.user?.name ?? "System"} · {item.createdAt.toLocaleString("id-ID")}
                  </small>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-state">
              <span>◷</span>
              <p>Belum ada aktivitas.</p>
            </div>
          )}
        </section>
      </div>
      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">CONTENT OVERVIEW</p>
              <h2>Ringkasan konten</h2>
            </div>
            <Link href="/pages">Kelola konten ↗</Link>
          </div>
          {[
            ["Pages", pages, publishedPages],
            ["Articles", articles, publishedArticles],
            ["Portfolio projects", portfolioItems, portfolioItems],
            ["Products", products, products],
            ["Drafts", draftPages + draftArticles, draftPages + draftArticles],
            ["Media Assets", media, media],
          ].map(([label, total, published]) => (
            <div className="list-row" key={label as string}>
              <div>
                <strong>{label}</strong>
                <small>
                  {label === "Drafts" ? "Menunggu workflow" : `${published} tersedia untuk publik`}
                </small>
              </div>
              <strong>{total}</strong>
            </div>
          ))}
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">EDITORIAL</p>
              <h2>Latest News</h2>
            </div>
            <Link href="/articles">Lihat semua ↗</Link>
          </div>
          {recentPosts.length ? (
            recentPosts.slice(0, 3).map((post) => {
              const translation = post.translations[0];
              return translation ? (
                <Link
                  className="dashboard-news-row"
                  href={`/articles/${encodeURIComponent(translation.slug)}`}
                  key={post.id}
                >
                  {post.featuredImage?.url ? (
                    <Image
                      src={post.featuredImage.url}
                      alt={post.featuredImage.altText ?? ""}
                      width={160}
                      height={112}
                      unoptimized={post.featuredImage.url.startsWith("http")}
                    />
                  ) : (
                    <span className="dashboard-news-placeholder" aria-hidden="true">
                      G
                    </span>
                  )}
                  <span>
                    <strong>{translation.title}</strong>
                    <small>{post.publishedAt?.toLocaleDateString("id-ID")}</small>
                  </span>
                </Link>
              ) : null;
            })
          ) : (
            <div className="empty-state">
              <p>Belum ada berita terbit.</p>
            </div>
          )}
        </section>
      </div>
    </CmsShell>
  );
}
