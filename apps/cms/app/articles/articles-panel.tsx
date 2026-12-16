"use client";

import { useEffect, useRef, useState } from "react";
import { publicSaveFeedback } from "../lib/revalidation-message";
import { InlineMediaUpload } from "../components/inline-media-upload";

type Translation = {
  id: string;
  locale: "id" | "en";
  title: string;
  slug: string;
  excerpt: string | null;
  body: unknown;
  seoTitle: string | null;
  seoDescription: string | null;
  isPublished?: boolean;
};
type Taxon = { id: string; name: string; slug: string };
type Image = { id: string; filename: string; url: string | null; altText: string | null };
type Article = {
  id: string;
  status: string;
  publishedAt: string | null;
  author: { id: string; name: string };
  translations: Translation[];
  categories: { category: Taxon }[];
  tags: { tag: Taxon }[];
  featuredImage: Image | null;
  relatedTo: { id: string; translations: { title: string; locale: "id" | "en" }[] }[];
};
type Props = {
  initialArticles: Article[];
  categories: Taxon[];
  tags: Taxon[];
  media: Image[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canPublish: boolean;
};
type Revision = {
  id: string;
  version: number;
  snapshot: unknown;
  createdAt: string;
  author: { name: string } | null;
};

function bodyHtml(body: unknown) {
  if (typeof body === "string") return body;
  if (body && typeof body === "object" && "html" in body && typeof body.html === "string")
    return body.html;
  return "";
}

export function ArticlesPanel({
  initialArticles,
  categories,
  tags,
  media,
  canCreate,
  canUpdate,
  canDelete,
  canPublish,
}: Props) {
  const [articles, setArticles] = useState(initialArticles);
  const [mediaItems, setMediaItems] = useState(media);
  const [active, setActive] = useState<Article | null>(null);
  const [locale, setLocale] = useState<"id" | "en">("id");
  const [html, setHtml] = useState("");
  const [isPublished, setIsPublished] = useState(false);
  const [message, setMessage] = useState("");
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [revisionMessage, setRevisionMessage] = useState("");
  const [imageChoice, setImageChoice] = useState("");
  const [featuredImageId, setFeaturedImageId] = useState("");
  const [pending, setPending] = useState(false);
  const editor = useRef<HTMLDivElement>(null);
  const translation = active?.translations.find((item) => item.locale === locale);
  const activeArticleId = active?.id;
  useEffect(() => {
    if (!activeArticleId || activeArticleId.startsWith("new:")) return;
    let cancelled = false;
    fetch(`/api/revisions?entityType=Post&entityId=${encodeURIComponent(activeArticleId)}`)
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled) setRevisions(data.revisions ?? []);
      })
      .catch(() => {
        if (!cancelled) setRevisionMessage("Riwayat revisi tidak dapat dimuat.");
      });
    return () => {
      cancelled = true;
    };
  }, [activeArticleId]);

  function edit(article: Article) {
    setActive(article);
    const translated =
      article.translations.find((item) => item.locale === "id") ?? article.translations[0];
    setLocale(translated?.locale ?? "id");
    setHtml(bodyHtml(translated?.body));
    setIsPublished(translated?.isPublished ?? false);
    setFeaturedImageId(article.featuredImage?.id ?? "");
    setMessage("");
  }
  function toolbar(command: string, value?: string) {
    editor.current?.focus();
    document.execCommand(command, false, value);
  }
  function insertImage(image: Image) {
    if (!image.url) return setMessage("Gambar publik tidak tersedia.");
    const escape = (value: string) =>
      value.replace(
        /[&<>"']/g,
        (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!,
      );
    const figure = `<figure><img src="${escape(image.url)}" alt="${escape(image.altText ?? "")}"><figcaption>${escape(image.altText ?? "")}</figcaption></figure>`;
    const nextHtml = `${editor.current?.innerHTML ?? html}${figure}`;
    if (editor.current) editor.current.innerHTML = nextHtml;
    setHtml(nextHtml);
    setMessage("Gambar ditambahkan ke isi artikel. Klik Simpan perubahan untuk menerbitkannya.");
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!active) return;
    const form = new FormData(event.currentTarget);
    const payload = {
      locale,
      title: form.get("title"),
      slug: form.get("slug"),
      excerpt: form.get("excerpt"),
      html: editor.current?.innerHTML ?? html,
      seoTitle: form.get("seoTitle"),
      seoDescription: form.get("seoDescription"),
      ...(canPublish ? { isPublished } : {}),
      featuredImageId: featuredImageId || null,
      categoryIds: form.getAll("categoryIds"),
      tagIds: form.getAll("tagIds"),
      relatedIds: form.getAll("relatedIds"),
      ...(canPublish
        ? {
            publishedAt: form.get("publishedAt")
              ? new Date(String(form.get("publishedAt"))).toISOString()
              : null,
          }
        : {}),
    };
    setPending(true);
    setMessage("Menyimpan artikel…");
    try {
      const response = await fetch(
        active.id.startsWith("new:") ? "/api/articles" : `/api/articles/${active.id}`,
        {
          method: active.id.startsWith("new:") ? "POST" : "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await response.json();
      if (!response.ok) return setMessage(data.error ?? "Artikel gagal disimpan.");
      const article = data.article as Article;
      setArticles((current) =>
        active.id.startsWith("new:")
          ? [article, ...current]
          : current.map((item) => (item.id === article.id ? article : item)),
      );
      setActive(article);
      setMessage(publicSaveFeedback(data, "Perubahan tersimpan. Revisi konten telah dicatat."));
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }
  async function changeStatus(article: Article, status: string) {
    setPending(true);
    try {
      const response = await fetch(`/api/articles/${article.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) return setMessage(data.error ?? "Status gagal diubah.");
      setArticles((current) =>
        current.map((item) => (item.id === article.id ? data.article : item)),
      );
      setMessage(
        publicSaveFeedback(
          data,
          status === "PUBLISHED" ? "Artikel dipublikasikan." : "Status artikel diperbarui.",
        ),
      );
    } finally {
      setPending(false);
    }
  }
  async function remove(article: Article) {
    if (!window.confirm("Hapus artikel ini? Riwayat artikel akan ikut dihapus.")) return;
    setPending(true);
    try {
      const response = await fetch(`/api/articles/${article.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) return setMessage(data.error ?? "Artikel gagal dihapus.");
      setArticles((current) => current.filter((item) => item.id !== article.id));
      if (active?.id === article.id) setActive(null);
      setMessage(publicSaveFeedback(data, "Artikel dihapus."));
    } finally {
      setPending(false);
    }
  }
  function startArticle() {
    setActive({
      id: `new:${crypto.randomUUID()}`,
      status: "DRAFT",
      publishedAt: null,
      author: { id: "", name: "Anda" },
      translations: [],
      categories: [],
      tags: [],
      featuredImage: null,
      relatedTo: [],
    });
    setLocale("id");
    setHtml("");
    setFeaturedImageId("");
    setMessage("");
    setRevisions([]);
  }
  return (
    <>
      <section className="panel article-list-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">CONTENT</p>
            <h2>Semua artikel</h2>
          </div>
          {canCreate && (
            <button className="button button-primary" onClick={startArticle} disabled={pending}>
              Artikel baru
            </button>
          )}
        </div>
        {message && !active && (
          <p className="form-notice" role="status">
            {message}
          </p>
        )}
        {articles.length ? (
          articles.map((article) => {
            const title =
              article.translations.find((item) => item.locale === "id")?.title ??
              article.translations[0]?.title ??
              "Tanpa judul";
            return (
              <div className="list-row article-row" key={article.id}>
                <span className={`status-dot status-${article.status.toLowerCase()}`} />
                <div>
                  <strong>{title}</strong>
                  <small>
                    {article.author.name} ·{" "}
                    {article.categories.map(({ category }) => category.name).join(", ") ||
                      "Tanpa kategori"}
                  </small>
                </div>
                <span className="badge">{article.status}</span>
                <div className="article-row-actions">
                  <button className="text-button" onClick={() => edit(article)}>
                    Edit
                  </button>
                  <a
                    className="text-button"
                    href={`/preview/articles/${article.id}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Preview
                  </a>
                  {canPublish && (
                    <button
                      className="text-button"
                      disabled={pending}
                      aria-busy={pending || undefined}
                      onClick={() =>
                        void changeStatus(
                          article,
                          article.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED",
                        )
                      }
                    >
                      {pending && <span className="button-spinner" aria-hidden="true" />}
                      {article.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                    </button>
                  )}
                  {canDelete && (
                    <button
                      className="text-button danger"
                      disabled={pending}
                      aria-busy={pending || undefined}
                      onClick={() => void remove(article)}
                    >
                      {pending && <span className="button-spinner" aria-hidden="true" />}
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="empty-state">
            <p>Belum ada artikel.</p>
            <small>Mulai dengan membuat artikel pertama Galung.</small>
          </div>
        )}
      </section>
      {active && (
        <form
          key={active.id}
          className="panel article-editor"
          onSubmit={save}
          aria-busy={pending || undefined}
        >
          <div className="page-editor-heading">
            <div>
              <p className="eyebrow">ARTICLE EDITOR</p>
              <h2>{active.id.startsWith("new:") ? "Artikel baru" : "Edit artikel"}</h2>
            </div>
            <label>
              Bahasa
              <select
                value={locale}
                onChange={(event) => {
                  const next = event.target.value as "id" | "en";
                  const nextTranslation = active.translations.find((item) => item.locale === next);
                  setLocale(next);
                  setHtml(bodyHtml(nextTranslation?.body));
                  setIsPublished(nextTranslation?.isPublished ?? false);
                }}
              >
                <option value="id">Indonesia</option>
                <option value="en">English</option>
              </select>
            </label>
          </div>
          <label className="article-field">
            Judul
            <input
              name="title"
              key={`${active.id}-${locale}-title`}
              defaultValue={translation?.title ?? ""}
              required
              maxLength={200}
            />
          </label>
          <label className="article-field">
            Slug
            <input
              name="slug"
              key={`${active.id}-${locale}-slug`}
              defaultValue={translation?.slug ?? ""}
              placeholder="otomatis-dari-judul"
            />
          </label>
          <label className="article-field">
            Ringkasan
            <textarea
              name="excerpt"
              key={`${active.id}-${locale}-excerpt`}
              defaultValue={translation?.excerpt ?? ""}
              rows={2}
              maxLength={500}
            />
          </label>
          <fieldset className="rich-editor">
            <legend>Konten artikel</legend>
            <div className="rich-toolbar" aria-label="Format teks">
              <button
                type="button"
                aria-label="Heading 2"
                onClick={() => toolbar("formatBlock", "h2")}
              >
                H2
              </button>
              <button
                type="button"
                aria-label="Heading 3"
                onClick={() => toolbar("formatBlock", "h3")}
              >
                H3
              </button>
              <button
                type="button"
                aria-label="Paragraf"
                onClick={() => toolbar("formatBlock", "p")}
              >
                ¶
              </button>
              <button type="button" aria-label="Tebal" onClick={() => toolbar("bold")}>
                <strong>B</strong>
              </button>
              <button type="button" aria-label="Miring" onClick={() => toolbar("italic")}>
                <em>I</em>
              </button>
              <button
                type="button"
                aria-label="Daftar bernomor"
                onClick={() => toolbar("insertOrderedList")}
              >
                1.
              </button>
              <button
                type="button"
                aria-label="Daftar bullet"
                onClick={() => toolbar("insertUnorderedList")}
              >
                •
              </button>
              <button
                type="button"
                aria-label="Kutipan"
                onClick={() => toolbar("formatBlock", "blockquote")}
              >
                “ ”
              </button>
              <button
                type="button"
                aria-label="Tambahkan tautan"
                onClick={() => {
                  const url = window.prompt("URL tautan (https:// atau mailto:)");
                  if (url && /^(https?:\/\/|mailto:)/i.test(url)) toolbar("createLink", url);
                }}
              >
                Tautan
              </button>
              <select
                aria-label="Pilih gambar dari Media Library"
                value={imageChoice}
                onChange={(event) => setImageChoice(event.target.value)}
              >
                <option value="">Pilih gambar…</option>
                {mediaItems.map((image) => (
                  <option value={image.id} key={image.id}>
                    {image.altText || image.filename}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Tambahkan gambar dengan caption"
                onClick={() => {
                  const selectedImage = mediaItems.find((image) => image.id === imageChoice);
                  if (!selectedImage?.url)
                    return setMessage("Pilih gambar publik dari Media Library terlebih dahulu.");
                  insertImage(selectedImage);
                }}
              >
                Gambar
              </button>
              <InlineMediaUpload
                compact
                onUploaded={(uploaded) => {
                  setMediaItems((current) => [uploaded, ...current]);
                  setImageChoice(uploaded.id);
                  insertImage(uploaded);
                }}
                onError={setMessage}
              />
            </div>
            <div
              key={`${active.id}-${locale}`}
              ref={editor}
              className="rich-content"
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-label="Konten artikel"
              aria-multiline="true"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </fieldset>
          <div className="article-meta-grid">
            <label className="article-field">
              Foto kartu berita
              <select
                name="featuredImageId"
                value={featuredImageId}
                onChange={(event) => setFeaturedImageId(event.target.value)}
              >
                <option value="">Gunakan gambar pertama dalam artikel</option>
                {mediaItems.map((image) => (
                  <option value={image.id} key={image.id}>
                    {image.altText || image.filename}
                  </option>
                ))}
              </select>
              <small>
                Foto ini dipakai pada kartu berita di halaman utama dan daftar artikel.
              </small>
            </label>
            <InlineMediaUpload
              onUploaded={(uploaded) => {
                setMediaItems((current) => [uploaded, ...current]);
                setFeaturedImageId(uploaded.id);
              }}
              onError={setMessage}
            />
            <fieldset className="article-choice">
              <legend>Kategori</legend>
              {categories.length ? (
                categories.map((category) => (
                  <label key={category.id}>
                    <input
                      type="checkbox"
                      name="categoryIds"
                      value={category.id}
                      defaultChecked={active.categories.some(
                        ({ category: selected }) => selected.id === category.id,
                      )}
                    />
                    {category.name}
                  </label>
                ))
              ) : (
                <small>Buat kategori di Taxonomy.</small>
              )}
            </fieldset>
            <fieldset className="article-choice">
              <legend>Tag</legend>
              {tags.length ? (
                tags.map((tag) => (
                  <label key={tag.id}>
                    <input
                      type="checkbox"
                      name="tagIds"
                      value={tag.id}
                      defaultChecked={active.tags.some(
                        ({ tag: selected }) => selected.id === tag.id,
                      )}
                    />
                    {tag.name}
                  </label>
                ))
              ) : (
                <small>Buat tag di Taxonomy.</small>
              )}
            </fieldset>
            <fieldset className="article-choice">
              <legend>Artikel terkait</legend>
              {articles.filter((article) => article.id !== active.id).length ? (
                articles
                  .filter((article) => article.id !== active.id)
                  .map((article) => (
                    <label key={article.id}>
                      <input
                        type="checkbox"
                        name="relatedIds"
                        value={article.id}
                        defaultChecked={active.relatedTo.some(({ id }) => id === article.id)}
                      />
                      {article.translations.find((item) => item.locale === locale)?.title ??
                        article.translations[0]?.title ??
                        "Tanpa judul"}
                    </label>
                  ))
              ) : (
                <small>Artikel terkait akan tersedia setelah ada artikel lain.</small>
              )}
            </fieldset>
          </div>
          <label className="article-field">
            Tanggal publikasi
            <input
              name="publishedAt"
              type="datetime-local"
              disabled={!canPublish}
              key={`${active.id}-publishedAt`}
              defaultValue={
                active.publishedAt ? new Date(active.publishedAt).toISOString().slice(0, 16) : ""
              }
            />
          </label>
          <details className="article-seo">
            <summary>SEO</summary>
            <label className="article-field">
              <span>
                <input
                  name="isPublished"
                  type="checkbox"
                  checked={isPublished}
                  disabled={!canPublish}
                  onChange={(event) => setIsPublished(event.target.checked)}
                />{" "}
                Publikasikan terjemahan {locale.toUpperCase()}
              </span>
            </label>
            <label className="article-field">
              SEO title
              <input name="seoTitle" defaultValue={translation?.seoTitle ?? ""} maxLength={200} />
            </label>
            <label className="article-field">
              SEO description
              <textarea
                name="seoDescription"
                defaultValue={translation?.seoDescription ?? ""}
                rows={2}
                maxLength={320}
              />
            </label>
          </details>
          {message && (
            <p className="form-notice" role="status">
              {message}
            </p>
          )}
          {!active.id.startsWith("new:") && (
            <details className="revision-history">
              <summary>Riwayat konten ({revisions.length})</summary>
              {revisionMessage && <p role="status">{revisionMessage}</p>}
              {revisions.map((revision) => {
                const snapshot = revision.snapshot as {
                  locale?: string;
                  translation?: { title?: string; excerpt?: string | null };
                  status?: string;
                };
                return (
                  <div className="revision-row" key={revision.id}>
                    <div>
                      <strong>
                        Revisi {revision.version}: {snapshot.translation?.title ?? "Konten artikel"}
                      </strong>
                      <small>
                        {revision.author?.name ?? "Pengguna nonaktif"} ·{" "}
                        {new Date(revision.createdAt).toLocaleString("id-ID")} ·{" "}
                        {snapshot.locale ?? "id"} · {snapshot.status ?? "DRAFT"}
                      </small>
                    </div>
                    <details>
                      <summary>Tinjau snapshot</summary>
                      <pre className="revision-snapshot">{JSON.stringify(snapshot, null, 2)}</pre>
                    </details>
                    {canUpdate && (
                      <button
                        type="button"
                        className="text-button"
                        onClick={async () => {
                          if (
                            !window.confirm(
                              `Pulihkan revisi ${revision.version}? Perubahan saat ini akan tersimpan sebagai revisi baru.`,
                            )
                          )
                            return;
                          const response = await fetch("/api/revisions", {
                            method: "POST",
                            headers: { "content-type": "application/json" },
                            body: JSON.stringify({
                              entityType: "Post",
                              entityId: active.id,
                              revisionId: revision.id,
                            }),
                          });
                          const data = await response.json();
                          if (!response.ok)
                            return setRevisionMessage(data.error ?? "Revisi gagal dipulihkan.");
                          window.location.reload();
                        }}
                      >
                        Pulihkan
                      </button>
                    )}
                  </div>
                );
              })}
            </details>
          )}
          <div className="page-editor-footer">
            <span>
              Penulis: {active.author.name} · Status: {active.status}
            </span>
            <div>
              <button type="button" className="button" onClick={() => setActive(null)}>
                Tutup
              </button>{" "}
              <button
                className="button button-primary"
                disabled={pending || (!canCreate && !canUpdate)}
                aria-busy={pending || undefined}
              >
                {pending && <span className="button-spinner" aria-hidden="true" />}
                {pending
                  ? "Menyimpan…"
                  : active.id.startsWith("new:")
                    ? "Buat draft"
                    : "Simpan perubahan"}
              </button>
            </div>
          </div>
        </form>
      )}
    </>
  );
}
