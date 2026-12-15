import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";

export const dynamic = "force-dynamic";

type TranslationRecord = {
  id: string;
  label: string;
  locales: string[];
  publishedLocales: string[];
};

function translationRows(records: TranslationRecord[], kind: string, href: string) {
  return records.map((record) => {
    const missing = (["id", "en"] as const).filter((locale) => !record.locales.includes(locale));
    return {
      ...record,
      kind,
      href,
      missing,
      complete: missing.length === 0,
    };
  });
}

export default async function TranslationsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "content.read")) redirect("/dashboard");

  const [pages, articles, products, portfolio] = await Promise.all([
    db.page.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        key: true,
        translations: { select: { locale: true, isPublished: true } },
      },
    }),
    db.post.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        translations: {
          select: { locale: true, title: true, isPublished: true },
          orderBy: { locale: "asc" },
        },
      },
    }),
    db.product.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        key: true,
        translations: { select: { locale: true, title: true, isPublished: true } },
      },
    }),
    db.portfolioProject.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        translations: { select: { locale: true, title: true, isPublished: true } },
      },
    }),
  ]);

  const rows = [
    ...translationRows(
      pages.map((record) => ({
        id: record.id,
        label: record.key,
        locales: record.translations.map((item) => item.locale),
        publishedLocales: record.translations
          .filter((item) => item.isPublished)
          .map((item) => item.locale),
      })),
      "Halaman",
      "/pages",
    ),
    ...translationRows(
      articles.map((record) => ({
        id: record.id,
        label:
          record.translations.find((item) => item.locale === "id")?.title ??
          record.translations[0]?.title ??
          "Artikel tanpa judul",
        locales: record.translations.map((item) => item.locale),
        publishedLocales: record.translations
          .filter((item) => item.isPublished)
          .map((item) => item.locale),
      })),
      "Berita",
      "/articles",
    ),
    ...translationRows(
      products.map((record) => ({
        id: record.id,
        label: record.translations.find((item) => item.locale === "id")?.title ?? record.key,
        locales: record.translations.map((item) => item.locale),
        publishedLocales: record.translations
          .filter((item) => item.isPublished)
          .map((item) => item.locale),
      })),
      "Produk",
      "/products",
    ),
    ...translationRows(
      portfolio.map((record) => ({
        id: record.id,
        label:
          record.translations.find((item) => item.locale === "id")?.title ??
          record.translations[0]?.title ??
          "Project tanpa judul",
        locales: record.translations.map((item) => item.locale),
        publishedLocales: record.translations
          .filter((item) => item.isPublished)
          .map((item) => item.locale),
      })),
      "Portfolio",
      "/portfolio",
    ),
  ];
  const completeCount = rows.filter((row) => row.complete).length;
  const missingCount = rows.length - completeCount;

  return (
    <CmsShell user={user} title="Translation Manager" breadcrumb="Translation Manager">
      <p className="eyebrow">LOCALIZATION</p>
      <h1>Translation Manager</h1>
      <p className="muted">Pantau ketersediaan bahasa Indonesia dan English untuk konten CMS.</p>
      <section className="translation-summary" aria-label="Ringkasan terjemahan">
        <article className="panel">
          <span>Total konten</span>
          <strong>{rows.length}</strong>
        </article>
        <article className="panel">
          <span>Lengkap, ID dan EN</span>
          <strong>{completeCount}</strong>
        </article>
        <article className="panel">
          <span>Perlu terjemahan</span>
          <strong>{missingCount}</strong>
        </article>
      </section>
      <section className="panel translation-table-panel" aria-labelledby="translation-list-title">
        <div className="section-builder-title">
          <div>
            <h2 id="translation-list-title">Status per konten</h2>
            <p>Status dihitung dari rekaman terjemahan yang tersimpan.</p>
          </div>
        </div>
        {rows.length ? (
          <div className="translation-table-scroll">
            <table className="translation-table">
              <thead>
                <tr>
                  <th scope="col">Konten</th>
                  <th scope="col">Bahasa Indonesia</th>
                  <th scope="col">English</th>
                  <th scope="col">Status</th>
                  <th scope="col">Kelola</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={`${row.kind}-${row.id}`}>
                    <th scope="row">
                      <span>{row.label}</span>
                      <small>{row.kind}</small>
                    </th>
                    <td>
                      {row.locales.includes("id")
                        ? row.publishedLocales.includes("id")
                          ? "Published"
                          : "Draft"
                        : "Belum ada"}
                    </td>
                    <td>
                      {row.locales.includes("en")
                        ? row.publishedLocales.includes("en")
                          ? "Published"
                          : "Draft"
                        : "Missing"}
                    </td>
                    <td>
                      <span
                        className={`translation-status ${row.complete ? "complete" : "incomplete"}`}
                      >
                        {row.complete
                          ? "Lengkap"
                          : `Kurang ${row.missing.map((locale) => locale.toUpperCase()).join(", ")}`}
                      </span>
                    </td>
                    <td>
                      <a className="text-button" href={row.href}>
                        Buka editor
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <p>Belum ada konten yang perlu diterjemahkan.</p>
          </div>
        )}
      </section>
    </CmsShell>
  );
}
