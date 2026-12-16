"use client";

import { useState } from "react";
import { publicSaveFeedback } from "../lib/revalidation-message";
import { InlineMediaUpload } from "../components/inline-media-upload";

type ProductTranslation = {
  id?: string;
  locale: "id" | "en";
  title: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  features: string[];
  howItWorks: string[];
  useCases: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  isPublished?: boolean;
};
type Product = {
  id: string;
  key: string;
  status: string;
  featuredImageId: string | null;
  featuredImage: { id: string; filename: string } | null;
  translations: ProductTranslation[];
  releases: { id: string; platform: string; version: string; isPublished: boolean }[];
};
type Media = { id: string; filename: string; altText: string | null };
type TranslationDraft = Omit<ProductTranslation, "id">;

const blankTranslation = (locale: "id" | "en"): TranslationDraft => ({
  locale,
  title: "",
  slug: "",
  tagline: "",
  description: "",
  features: [],
  howItWorks: [],
  useCases: [],
  seoTitle: "",
  seoDescription: "",
  isPublished: false,
});
const lines = (items: string[]) => items.join("\n");
const fromLines = (value: string) =>
  value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);

export function ProductPanel({
  initialProducts,
  media,
  canCreate,
  canUpdate,
  canDelete,
  canPublish,
}: {
  initialProducts: Product[];
  media: Media[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canPublish: boolean;
}) {
  const [products, setProducts] = useState(initialProducts);
  const [mediaItems, setMediaItems] = useState(media);
  const [active, setActive] = useState<Product | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [key, setKey] = useState("");
  const [imageId, setImageId] = useState("");
  const [status, setStatus] = useState("DRAFT");
  const [translations, setTranslations] = useState<Record<"id" | "en", TranslationDraft>>({
    id: blankTranslation("id"),
    en: blankTranslation("en"),
  });
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  function start(product?: Product) {
    setShowEditor(true);
    setActive(product ?? null);
    setKey(product?.key ?? "");
    setImageId(product?.featuredImageId ?? "");
    setStatus(product?.status ?? "DRAFT");
    const next = { id: blankTranslation("id"), en: blankTranslation("en") };
    product?.translations.forEach((translation) => {
      next[translation.locale] = {
        locale: translation.locale,
        title: translation.title,
        slug: translation.slug,
        tagline: translation.tagline ?? "",
        description: translation.description ?? "",
        features: translation.features,
        howItWorks: translation.howItWorks,
        useCases: translation.useCases,
        seoTitle: translation.seoTitle ?? "",
        seoDescription: translation.seoDescription ?? "",
        isPublished: translation.isPublished,
      };
    });
    setTranslations(next);
    setMessage("");
  }

  function update(locale: "id" | "en", field: keyof TranslationDraft, value: string) {
    setTranslations((current) => ({
      ...current,
      [locale]: {
        ...current[locale],
        [field]: ["features", "howItWorks", "useCases"].includes(field) ? fromLines(value) : value,
      },
    }));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!active && !canCreate) return;
    if (active && !canUpdate) return;
    setPending(true);
    setMessage("");
    const payload = {
      ...(active ? { id: active.id } : {}),
      key,
      status,
      featuredImageId: imageId || null,
      translations: (["id", "en"] as const)
        .map((locale) => translations[locale])
        .map((translation) =>
          canPublish ? translation : { ...translation, isPublished: undefined },
        )
        .filter((translation) => translation.title.trim() && translation.slug.trim()),
    };
    try {
      const response = await fetch("/api/products", {
        method: active ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) return setMessage(data.error ?? "Produk gagal disimpan.");
      const saved = data.product as Product;
      setProducts((current) =>
        active ? current.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...current],
      );
      setActive(saved);
      setShowEditor(true);
      setMessage(publicSaveFeedback(data, "Produk tersimpan."));
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function remove(product: Product) {
    if (
      !canDelete ||
      !window.confirm(
        `Hapus produk “${product.translations[0]?.title ?? product.key}” beserta rilisnya?`,
      )
    )
      return;
    const response = await fetch(`/api/products?id=${encodeURIComponent(product.id)}`, {
      method: "DELETE",
    });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error ?? "Produk gagal dihapus.");
    setProducts((current) => current.filter((item) => item.id !== product.id));
    if (active?.id === product.id) {
      setActive(null);
      setShowEditor(false);
    }
    setMessage(publicSaveFeedback(data, "Produk dihapus."));
  }

  async function publish(product: Product) {
    if (!canPublish) return;
    const response = await fetch("/api/products", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: product.id,
        status: product.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED",
      }),
    });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error ?? "Status produk gagal diubah.");
    setProducts((current) => current.map((item) => (item.id === product.id ? data.product : item)));
    if (active?.id === product.id) start(data.product);
    setMessage(
      publicSaveFeedback(
        data,
        product.status === "PUBLISHED" ? "Produk dikembalikan ke draft." : "Produk dipublikasikan.",
      ),
    );
  }

  return (
    <div className="catalog-layout">
      <section className="panel catalog-list">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">PRODUCT MANAGEMENT</p>
            <h2>Produk</h2>
          </div>
          {canCreate && (
            <button className="button button-primary" type="button" onClick={() => start()}>
              Tambah produk
            </button>
          )}
        </div>
        {message && (
          <p className="form-notice" role="status">
            {message}
          </p>
        )}
        {products.length ? (
          products.map((product) => (
            <article className="catalog-row" key={product.id}>
              <div>
                <strong>
                  {product.translations.find((item) => item.locale === "id")?.title ?? product.key}
                </strong>
                <small>
                  {product.key} · {product.status} · {product.releases.length} rilis
                </small>
              </div>
              <div className="catalog-actions">
                {canUpdate && (
                  <button type="button" className="text-button" onClick={() => start(product)}>
                    Edit
                  </button>
                )}
                {canPublish && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => void publish(product)}
                  >
                    {product.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    className="text-button danger"
                    onClick={() => void remove(product)}
                  >
                    Hapus
                  </button>
                )}
              </div>
            </article>
          ))
        ) : (
          <div className="empty-state">
            <p>Belum ada produk.</p>
            <small>Produk hanya akan tampil di website setelah dipublikasikan.</small>
          </div>
        )}
      </section>

      {showEditor ? (
        <form className="panel catalog-editor" onSubmit={save}>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">PRODUCT EDITOR</p>
              <h2>{active ? "Edit produk" : "Produk baru"}</h2>
            </div>
            <div className="catalog-editor-heading-actions">
              <span className={`badge ${status === "PUBLISHED" ? "status-success" : ""}`}>
                {status}
              </span>
              <button type="button" className="text-button" onClick={() => setShowEditor(false)}>
                Tutup
              </button>
            </div>
          </div>
          <label className="article-field">
            Product key
            <input
              value={key}
              onChange={(event) => setKey(event.target.value)}
              required
              maxLength={100}
              placeholder="galung-software"
            />
          </label>
          <label className="article-field">
            Gambar produk
            <select value={imageId} onChange={(event) => setImageId(event.target.value)}>
              <option value="">Tanpa gambar</option>
              {mediaItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.altText || item.filename}
                </option>
              ))}
            </select>
          </label>
          <InlineMediaUpload
            onUploaded={(uploaded) => {
              setMediaItems((current) => [uploaded, ...current]);
              setImageId(uploaded.id);
            }}
            onError={setMessage}
          />
          <label className="article-field">
            Status
            <select
              value={status}
              disabled={!canPublish}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="DRAFT">Draft</option>
              <option value="IN_REVIEW">Dalam review</option>
              <option value="APPROVED">Disetujui</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>
          {(["id", "en"] as const).map((locale) => (
            <fieldset className="catalog-locale" key={locale}>
              <legend>{locale === "id" ? "Bahasa Indonesia" : "English"}</legend>
              <label className="article-field">
                <span>
                  <input
                    type="checkbox"
                    checked={translations[locale].isPublished}
                    disabled={!canPublish}
                    onChange={(event) =>
                      setTranslations((current) => ({
                        ...current,
                        [locale]: { ...current[locale], isPublished: event.target.checked },
                      }))
                    }
                  />{" "}
                  Publikasikan terjemahan
                </span>
              </label>
              <label className="article-field">
                Judul
                <input
                  value={translations[locale].title}
                  onChange={(event) => update(locale, "title", event.target.value)}
                  maxLength={200}
                  required={locale === "id"}
                />
              </label>
              <label className="article-field">
                Slug
                <input
                  value={translations[locale].slug}
                  onChange={(event) => update(locale, "slug", event.target.value)}
                  maxLength={160}
                  required={locale === "id"}
                />
              </label>
              <label className="article-field">
                Tagline
                <input
                  value={translations[locale].tagline ?? ""}
                  onChange={(event) => update(locale, "tagline", event.target.value)}
                  maxLength={500}
                />
              </label>
              <label className="article-field">
                Deskripsi
                <textarea
                  rows={4}
                  value={translations[locale].description ?? ""}
                  onChange={(event) => update(locale, "description", event.target.value)}
                  maxLength={10_000}
                />
              </label>
              <label className="article-field">
                Fitur (satu per baris)
                <textarea
                  required={locale === "id"}
                  rows={3}
                  value={lines(translations[locale].features)}
                  onChange={(event) => update(locale, "features", event.target.value)}
                />
              </label>
              <label className="article-field">
                Cara kerja (satu per baris)
                <textarea
                  required={locale === "id"}
                  rows={3}
                  value={lines(translations[locale].howItWorks)}
                  onChange={(event) => update(locale, "howItWorks", event.target.value)}
                />
              </label>
              <label className="article-field">
                Use cases (satu per baris)
                <textarea
                  required={locale === "id"}
                  rows={3}
                  value={lines(translations[locale].useCases)}
                  onChange={(event) => update(locale, "useCases", event.target.value)}
                />
              </label>
              <label className="article-field">
                SEO title
                <input
                  value={translations[locale].seoTitle ?? ""}
                  onChange={(event) => update(locale, "seoTitle", event.target.value)}
                  maxLength={200}
                />
              </label>
              <label className="article-field">
                SEO description
                <textarea
                  rows={2}
                  value={translations[locale].seoDescription ?? ""}
                  onChange={(event) => update(locale, "seoDescription", event.target.value)}
                  maxLength={320}
                />
              </label>
            </fieldset>
          ))}
          <button className="button button-primary" disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan produk"}
          </button>
          {message && (
            <p className="form-notice" role="status">
              {message}
            </p>
          )}
        </form>
      ) : null}
    </div>
  );
}
