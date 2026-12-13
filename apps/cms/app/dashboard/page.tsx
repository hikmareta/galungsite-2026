import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const [pages, articles, publishedPages, publishedArticles, draftPages, draftArticles, media, activity, recentPosts] =
    await Promise.all([
      db.page.count(),
      db.post.count(),
      db.page.count({ where: { status: "PUBLISHED" } }),
      db.post.count({ where: { status: "PUBLISHED" } }),
      db.page.count({ where: { status: "DRAFT" } }),
      db.post.count({ where: { status: "DRAFT" } }),
      db.media.count(),
      db.auditLog.findMany({ take: 6, orderBy: { createdAt: "desc" }, include: { user: true } }),
      db.post.findMany({ take: 5, orderBy: { updatedAt: "desc" }, include: { translations: true } }),
    ]);

  return (
    <CmsShell user={user} title="Dashboard" breadcrumb="Overview">
      <div className="welcome-row">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Selamat datang, {user.name.split(" ")[0]}</h1>
          <p className="muted">Pantau konten dan aktivitas Galung dari satu tempat.</p>
        </div>
        {user.permissions.includes("users.manage") || user.roles.includes("ADMIN") ? <Link className="button button-primary" href="/users">Kelola pengguna</Link> : null}
      </div>
      <section className="metric-grid" aria-label="Ringkasan konten">
        {[
          ["Halaman", pages, `${publishedPages} published`],
          ["Artikel", articles, `${publishedArticles} published`],
          ["Draft", draftPages + draftArticles, "Halaman dan artikel"],
          ["Media", media, "File tersimpan"],
        ].map(([label, value, hint]) => (
          <article className="metric-card" key={label as string}>
            <span className="metric-icon">{label === "Media" ? "◈" : label === "Draft" ? "✎" : "▦"}</span>
            <p>{label}</p><strong>{value}</strong><small>{hint}</small>
          </article>
        ))}
      </section>
      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-heading"><div><p className="eyebrow">CONTENT</p><h2>Artikel terakhir diperbarui</h2></div></div>
          {recentPosts.length ? recentPosts.map((post) => (
            <div className="list-row" key={post.id}><span className={`status-dot status-${post.status.toLowerCase()}`} /><div><strong>{post.translations[0]?.title ?? "Artikel tanpa judul"}</strong><small>Diperbarui {post.updatedAt.toLocaleDateString("id-ID")}</small></div><span className="badge">{post.status}</span></div>
          )) : <div className="empty-state"><span>✦</span><p>Belum ada artikel.</p><small>Artikel baru akan muncul di sini.</small></div>}
        </section>
        <section className="panel">
          <div className="panel-heading"><div><p className="eyebrow">ACTIVITY</p><h2>Aktivitas terakhir</h2></div>{(user.roles.includes("ADMIN") || user.permissions.includes("audit.read")) && <Link href="/activity-logs">Log aktivitas</Link>}</div>
          {activity.length ? activity.map((item) => <div className="activity-row" key={item.id}><span className="avatar">{(item.user?.name ?? "?")[0]}</span><div><strong>{item.action}</strong><small>{item.user?.name ?? "System"} · {item.createdAt.toLocaleString("id-ID")}</small></div></div>) : <div className="empty-state"><span>◷</span><p>Belum ada aktivitas.</p></div>}
        </section>
      </div>
    </CmsShell>
  );
}
