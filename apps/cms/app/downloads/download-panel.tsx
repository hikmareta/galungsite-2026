"use client";

import { useState } from "react";
import { publicSaveFeedback } from "../lib/revalidation-message";

type Product = { id: string; key: string; translations: { locale: string; title: string }[] };
type Release = {
  id: string;
  productId: string;
  locale: "id" | "en";
  platform: string;
  version: string;
  downloadUrl: string;
  fileName: string | null;
  sizeBytes: number | null;
  checksum: string | null;
  systemRequirements: string[];
  installationGuide: string[];
  faq: { question: string; answer: string }[];
  releaseNotes: string | null;
  isPublished: boolean;
  releasedAt: string | null;
  product: Product;
};
type Draft = Omit<Release, "id" | "product">;
const blank: Draft = {
  productId: "",
  locale: "id",
  platform: "windows",
  version: "",
  downloadUrl: "",
  fileName: "",
  sizeBytes: null,
  checksum: "",
  systemRequirements: [],
  installationGuide: [],
  faq: [],
  releaseNotes: "",
  isPublished: false,
  releasedAt: null,
};
const toLines = (value: unknown) => (Array.isArray(value) ? value.join("\n") : "");
const fromLines = (value: string) =>
  value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
const faqToText = (value: unknown) =>
  Array.isArray(value) ? value.map((item) => `${item.question} | ${item.answer}`).join("\n") : "";
const faqFromText = (value: string) =>
  value
    .split("\n")
    .map((line) => {
      const [question, ...answer] = line.split("|");
      return { question: question?.trim() ?? "", answer: answer.join("|").trim() };
    })
    .filter((item) => item.question && item.answer);

export function DownloadPanel({
  initialReleases,
  products,
  canCreate,
  canUpdate,
  canDelete,
  canPublish,
}: {
  initialReleases: Release[];
  products: Product[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canPublish: boolean;
}) {
  const [releases, setReleases] = useState(initialReleases);
  const [active, setActive] = useState<Release | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [draft, setDraft] = useState<Draft>({ ...blank, productId: products[0]?.id ?? "" });
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));
  function start(release?: Release) {
    setShowEditor(true);
    setActive(release ?? null);
    if (!release) {
      setDraft({ ...blank, productId: products[0]?.id ?? "" });
      return setMessage("");
    }
    setDraft({
      productId: release.productId,
      locale: release.locale,
      platform: release.platform,
      version: release.version,
      downloadUrl: release.downloadUrl,
      fileName: release.fileName ?? "",
      sizeBytes: release.sizeBytes,
      checksum: release.checksum ?? "",
      systemRequirements: release.systemRequirements,
      installationGuide: release.installationGuide,
      faq: release.faq,
      releaseNotes: release.releaseNotes ?? "",
      isPublished: release.isPublished,
      releasedAt: release.releasedAt,
    });
    setMessage("");
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active ? !canUpdate : !canCreate) return;
    setPending(true);
    setMessage("");
    const payload = {
      ...draft,
      sizeBytes: draft.sizeBytes ? Number(draft.sizeBytes) : null,
      releasedAt: draft.releasedAt || null,
    };
    try {
      const response = await fetch("/api/downloads", {
        method: active ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(active ? { id: active.id, ...payload } : payload),
      });
      const data = await response.json();
      if (!response.ok) return setMessage(data.error ?? "Rilis gagal disimpan.");
      const release = data.release as Release;
      setReleases((current) =>
        active
          ? current.map((item) => (item.id === release.id ? release : item))
          : [release, ...current],
      );
      setActive(release);
      setShowEditor(true);
       setMessage(publicSaveFeedback(data, "Informasi rilis tersimpan."));
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }
  async function remove(release: Release) {
    if (!canDelete || !window.confirm(`Hapus rilis ${release.platform} ${release.version}?`))
      return;
    const response = await fetch(`/api/downloads?id=${encodeURIComponent(release.id)}`, {
      method: "DELETE",
    });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error ?? "Rilis gagal dihapus.");
    setReleases((current) => current.filter((item) => item.id !== release.id));
    if (active?.id === release.id) {
      setActive(null);
      setShowEditor(false);
    }
    setMessage(publicSaveFeedback(data, "Rilis dihapus."));
  }
  const textArea = (label: string, key: "systemRequirements" | "installationGuide" | "faq") => (
    <label className="article-field">
      {label}
      <textarea
        required={key === "systemRequirements"}
        rows={key === "faq" ? 5 : 4}
        value={key === "faq" ? faqToText(draft.faq) : toLines(draft[key])}
        onChange={(event) =>
          update(
            key,
            key === "faq"
              ? faqFromText(event.target.value)
              : (fromLines(event.target.value) as Draft[typeof key]),
          )
        }
        placeholder={
          key === "faq"
            ? "Bagaimana memasang? | Unduh file lalu ikuti installer."
            : "Satu item per baris"
        }
      />
    </label>
  );
  return (
    <div className="catalog-layout">
      <section className="panel catalog-list">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">RELEASES</p>
            <h2>Download releases</h2>
          </div>
          {canCreate && (
            <button type="button" className="button button-primary" onClick={() => start()}>
              Tambah rilis
            </button>
          )}
        </div>
        {message && !active && (
          <p className="form-notice" role="status">
            {message}
          </p>
        )}
        {releases.length ? (
          releases.map((release) => (
            <article className="catalog-row" key={release.id}>
              <div>
                <strong>
                  {release.product.translations.find((item) => item.locale === "id")?.title ??
                    release.product.key}{" "}
                  · {release.platform} {release.version}
                </strong>
                <small>
                  {release.isPublished ? "Published" : "Draft"} ·{" "}
                  {release.fileName ?? release.downloadUrl}
                </small>
              </div>
              <div className="catalog-actions">
                {canUpdate && (
                  <button type="button" className="text-button" onClick={() => start(release)}>
                    Edit
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    className="text-button danger"
                    onClick={() => void remove(release)}
                  >
                    Hapus
                  </button>
                )}
              </div>
            </article>
          ))
        ) : (
          <div className="empty-state">
            <p>Belum ada rilis download.</p>
            <small>
              Website akan menampilkan empty state sampai rilis terverifikasi dipublikasikan.
            </small>
          </div>
        )}
      </section>
      {showEditor && (
        <form className="panel catalog-editor" onSubmit={save}>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">DOWNLOAD EDITOR</p>
              <h2>{active ? "Edit rilis" : "Rilis baru"}</h2>
            </div>
            <div className="catalog-editor-heading-actions">
              <span className={`badge ${draft.isPublished ? "status-success" : ""}`}>
                {draft.isPublished ? "PUBLISHED" : "DRAFT"}
              </span>
              <button type="button" className="text-button" onClick={() => setShowEditor(false)}>
                Tutup
              </button>
            </div>
          </div>
          <label className="article-field">
            Produk
            <select
              required
              value={draft.productId}
              onChange={(event) => update("productId", event.target.value)}
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.translations.find((item) => item.locale === "id")?.title ?? product.key}
                </option>
              ))}
            </select>
          </label>
          <label className="article-field">
            Bahasa rilis
            <select
              value={draft.locale}
              onChange={(event) => update("locale", event.target.value as "id" | "en")}
            >
              <option value="id">Bahasa Indonesia</option>
              <option value="en">English</option>
            </select>
          </label>
          <div className="article-meta-grid">
            <label className="article-field">
              Platform
              <select
                value={draft.platform}
                onChange={(event) => update("platform", event.target.value)}
              >
                {["windows", "macos", "linux", "android", "ios"].map((platform) => (
                  <option key={platform} value={platform}>
                    {platform}
                  </option>
                ))}
              </select>
            </label>
            <label className="article-field">
              Versi
              <input
                required
                value={draft.version}
                onChange={(event) => update("version", event.target.value)}
                placeholder="1.0.0"
              />
            </label>
          </div>
          <label className="article-field">
            URL download (HTTPS atau path /downloads/)
            <input
              required
              type="text"
              value={draft.downloadUrl}
              onChange={(event) => update("downloadUrl", event.target.value)}
              placeholder="https://downloads.galung.id/... atau /downloads/galung-installer"
            />
          </label>
          <div className="article-meta-grid">
            <label className="article-field">
              Nama file
              <input
                value={draft.fileName ?? ""}
                onChange={(event) => update("fileName", event.target.value)}
              />
            </label>
            <label className="article-field">
              Ukuran file (bytes)
              <input
                type="number"
                min="0"
                value={draft.sizeBytes ?? ""}
                onChange={(event) =>
                  update("sizeBytes", event.target.value ? Number(event.target.value) : null)
                }
              />
            </label>
          </div>
          <label className="article-field">
            Checksum
            <input
              value={draft.checksum ?? ""}
              onChange={(event) => update("checksum", event.target.value)}
              placeholder="SHA-256 (opsional)"
            />
          </label>
          <label className="article-field">
            Tanggal rilis
            <input
              type="date"
              value={draft.releasedAt ? draft.releasedAt.slice(0, 10) : ""}
              onChange={(event) =>
                update(
                  "releasedAt",
                  event.target.value
                    ? new Date(`${event.target.value}T12:00:00.000Z`).toISOString()
                    : null,
                )
              }
            />
          </label>
          {textArea("System requirements", "systemRequirements")}
          {textArea("Installation guide", "installationGuide")}
          {textArea("FAQ (format: pertanyaan | jawaban)", "faq")}
          <label className="article-field">
            Release notes
            <textarea
              rows={3}
              value={draft.releaseNotes ?? ""}
              onChange={(event) => update("releaseNotes", event.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={draft.isPublished}
              disabled={!canPublish}
              onChange={(event) => update("isPublished", event.target.checked)}
            />{" "}
            Publikasikan rilis (hanya gunakan file dan informasi terverifikasi)
          </label>
          {message && (
            <p className="form-notice" role="status">
              {message}
            </p>
          )}
          <button className="button button-primary" disabled={pending || !products.length}>
            {pending ? "Menyimpan…" : "Simpan rilis"}
          </button>
        </form>
      )}
    </div>
  );
}
