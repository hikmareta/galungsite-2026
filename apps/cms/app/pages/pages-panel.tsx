"use client";

import { useEffect, useRef, useState } from "react";
import { SECTION_TYPES, type PageSection, type SectionType } from "@galung/types";
import { publicSaveFeedback } from "../lib/revalidation-message";

type Translation = {
  id: string;
  locale: "id" | "en";
  title: string;
  slug: string;
  description: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  isPublished?: boolean;
  sections: unknown;
};
type PageStatus = "DRAFT" | "IN_REVIEW" | "APPROVED" | "PUBLISHED" | "ARCHIVED";
type Page = {
  id: string;
  key: string;
  status: PageStatus;
  createdAt: string | Date;
  updatedAt: string | Date;
  publishedAt: string | Date | null;
  translations: Translation[];
};
type InputKind = "text" | "textarea" | "url" | "image" | "number" | "list";
type Field = {
  key: string;
  label: string;
  kind?: InputKind;
  itemFields?: { key: string; label: string }[];
};
const definitions: Record<
  SectionType,
  { label: string; defaults: Record<string, unknown>; fields: Field[] }
> = {
  hero: {
    label: "Hero",
    defaults: {
      eyebrow: "",
      heading: "Judul utama",
      body: "",
      image: "",
      imageAlt: "",
      buttonLabel: "",
      buttonHref: "",
    },
    fields: [
      { key: "eyebrow", label: "Label kecil" },
      { key: "heading", label: "Judul" },
      { key: "body", label: "Deskripsi", kind: "textarea" },
      { key: "image", label: "URL gambar", kind: "image" },
      { key: "imageAlt", label: "Teks alternatif gambar" },
      { key: "buttonLabel", label: "Teks tombol" },
      { key: "buttonHref", label: "Tautan tombol", kind: "url" },
    ],
  },
  "rich-text": {
    label: "Rich Text",
    defaults: { heading: "Judul", body: "" },
    fields: [
      { key: "heading", label: "Judul" },
      { key: "body", label: "Isi (paragraf dipisahkan baris kosong)", kind: "textarea" },
    ],
  },
  "image-text": {
    label: "Image and Text",
    defaults: {
      heading: "Judul",
      body: "",
      image: "",
      imageAlt: "",
      imagePosition: "left",
      buttonLabel: "",
      buttonHref: "",
    },
    fields: [
      { key: "heading", label: "Judul" },
      { key: "body", label: "Isi", kind: "textarea" },
      { key: "image", label: "URL gambar", kind: "image" },
      { key: "imageAlt", label: "Teks alternatif" },
      { key: "imagePosition", label: "Posisi gambar (left/right)" },
      { key: "buttonLabel", label: "Teks tombol" },
      { key: "buttonHref", label: "Tautan tombol", kind: "url" },
    ],
  },
  "image-gallery": {
    label: "Image Gallery",
    defaults: { heading: "Galeri", images: [] },
    fields: [
      { key: "heading", label: "Judul" },
      {
        key: "images",
        label: "Gambar",
        kind: "list",
        itemFields: [
          { key: "src", label: "URL gambar" },
          { key: "alt", label: "Teks alternatif" },
        ],
      },
    ],
  },
  "feature-cards": {
    label: "Feature Cards",
    defaults: { heading: "Fitur", cards: [{ title: "Fitur baru", body: "Deskripsi fitur" }] },
    fields: [
      { key: "heading", label: "Judul" },
      {
        key: "cards",
        label: "Kartu fitur",
        kind: "list",
        itemFields: [
          { key: "title", label: "Judul kartu" },
          { key: "body", label: "Deskripsi" },
        ],
      },
    ],
  },
  statistics: {
    label: "Statistics",
    defaults: { heading: "Dampak", items: [{ value: "0", label: "Dampak" }] },
    fields: [
      { key: "heading", label: "Judul" },
      {
        key: "items",
        label: "Statistik",
        kind: "list",
        itemFields: [
          { key: "value", label: "Nilai" },
          { key: "label", label: "Keterangan" },
        ],
      },
    ],
  },
  "video-embed": {
    label: "Video Embed",
    defaults: { heading: "Video", url: "" },
    fields: [
      { key: "heading", label: "Judul" },
      { key: "url", label: "URL YouTube", kind: "url" },
    ],
  },
  quote: {
    label: "Quote",
    defaults: { quote: "Kutipan", attribution: "Nama narasumber" },
    fields: [
      { key: "quote", label: "Kutipan", kind: "textarea" },
      { key: "attribution", label: "Sumber" },
    ],
  },
  cta: {
    label: "CTA",
    defaults: {
      heading: "Ayo mulai",
      body: "",
      buttonLabel: "Hubungi kami",
      buttonHref: "/contact",
    },
    fields: [
      { key: "heading", label: "Judul" },
      { key: "body", label: "Deskripsi", kind: "textarea" },
      { key: "buttonLabel", label: "Teks tombol" },
      { key: "buttonHref", label: "Tautan tombol", kind: "url" },
    ],
  },
  "article-listing": {
    label: "Article Listing",
    defaults: { heading: "Artikel terbaru", count: 6 },
    fields: [
      { key: "heading", label: "Judul" },
      { key: "count", label: "Jumlah artikel", kind: "number" },
    ],
  },
  faq: {
    label: "FAQ",
    defaults: {
      heading: "Pertanyaan umum",
      items: [{ question: "Pertanyaan", answer: "Jawaban" }],
    },
    fields: [
      { key: "heading", label: "Judul" },
      {
        key: "items",
        label: "Daftar FAQ",
        kind: "list",
        itemFields: [
          { key: "question", label: "Pertanyaan" },
          { key: "answer", label: "Jawaban" },
        ],
      },
    ],
  },
  "team-profile": {
    label: "Team Profile",
    defaults: {
      heading: "Tim",
      members: [{ name: "Nama", role: "Peran", bio: "Profil", image: "", imageAlt: "" }],
    },
    fields: [
      { key: "heading", label: "Judul" },
      {
        key: "members",
        label: "Anggota tim",
        kind: "list",
        itemFields: [
          { key: "name", label: "Nama" },
          { key: "role", label: "Peran" },
          { key: "bio", label: "Profil singkat" },
          { key: "image", label: "URL foto" },
          { key: "imageAlt", label: "Teks alternatif foto" },
        ],
      },
    ],
  },
};

function translationFor(page: Page | null, locale: "id" | "en") {
  return page?.translations.find((item) => item.locale === locale);
}

export function PagesPanel({
  initialPages,
  initialSelectionId,
  canCreate,
  canUpdate,
  canDelete,
  canPublish,
}: {
  initialPages: Page[];
  initialSelectionId?: string;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canPublish: boolean;
}) {
  const selectedInitial = initialPages.find((page) => page.id === initialSelectionId) ?? null;
  const selectedTranslation = translationFor(selectedInitial, "id");
  const [pages, setPages] = useState(initialPages);
  const [selected, setSelected] = useState<Page | null>(selectedInitial);
  const [locale, setLocale] = useState<"id" | "en">("id");
  const [title, setTitle] = useState(selectedTranslation?.title ?? "");
  const [slug, setSlug] = useState(selectedTranslation?.slug ?? "");
  const [description, setDescription] = useState(selectedTranslation?.description ?? "");
  const [seoTitle, setSeoTitle] = useState(selectedTranslation?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(selectedTranslation?.seoDescription ?? "");
  const [isPublished, setIsPublished] = useState(selectedTranslation?.isPublished ?? false);
  const [sections, setSections] = useState<PageSection[]>(
    Array.isArray(selectedTranslation?.sections)
      ? (selectedTranslation.sections as PageSection[])
      : [],
  );
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [saveStatus, setSaveStatus] = useState("Perubahan belum disimpan.");
  const [activeTab, setActiveTab] = useState<"sections" | "seo" | "settings">("sections");
  const [addSectionOpen, setAddSectionOpen] = useState(false);
  const sectionPickerClose = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!addSectionOpen) {
      previousFocus.current?.focus();
      return;
    }
    previousFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    sectionPickerClose.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAddSectionOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [addSectionOpen]);

  function trapPickerFocus(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        "button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled)",
      ),
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function edit(page: Page, language: "id" | "en" = "id") {
    const translation = translationFor(page, language);
    setSelected(page);
    setLocale(language);
    setTitle(translation?.title ?? "");
    setSlug(translation?.slug ?? "");
    setDescription(translation?.description ?? "");
    setSeoTitle(translation?.seoTitle ?? "");
    setSeoDescription(translation?.seoDescription ?? "");
    setIsPublished(translation?.isPublished ?? false);
    setSections(
      (Array.isArray(translation?.sections) ? translation?.sections : []) as PageSection[],
    );
    setMessage("");
    setSaveStatus("Menyimpan halaman baru…");
    setActiveTab("sections");
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/pages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          key: form.get("key"),
          title: form.get("title"),
          slug: form.get("slug"),
          locale: form.get("locale"),
        }),
      });
      const data = await response.json();
      if (!response.ok) setMessage(data.error ?? "Gagal membuat halaman.");
      else {
        setPages((current) => [data.page, ...current]);
        const feedback = publicSaveFeedback(data, "Halaman dibuat sebagai draft.");
        setMessage(feedback);
        setSaveStatus(feedback);
        formElement.reset();
      }
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
      setSaveStatus("Penyimpanan gagal. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setPending(true);
    setMessage("");
    setSaveStatus("Menyimpan perubahan…");
    try {
      const response = await fetch(`/api/pages/${selected.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          locale,
          title,
          slug,
          description,
          seoTitle,
          seoDescription,
          sections,
          ...(canPublish ? { isPublished } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) setMessage(data.error ?? "Gagal menyimpan halaman.");
      else {
        setPages((current) => current.map((page) => (page.id === selected.id ? data.page : page)));
        setSelected(data.page);
        const feedback = publicSaveFeedback(
          data,
          data.version
            ? `Tersimpan sebagai revisi ${data.version}.`
            : "Terjemahan baru berhasil dibuat.",
        );
        setMessage(feedback);
        setSaveStatus(feedback);
      }
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
      setSaveStatus("Penyimpanan gagal. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function changeStatus(page: Page, status: PageStatus) {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch(`/api/pages/${page.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) setMessage(data.error ?? "Status gagal diubah.");
      else {
        setPages((current) => current.map((item) => (item.id === page.id ? data.page : item)));
        if (selected?.id === page.id) setSelected(data.page);
        setMessage(
          publicSaveFeedback(
            data,
            status === "PUBLISHED" ? "Halaman dipublikasikan." : "Halaman dikembalikan ke draft.",
          ),
        );
      }
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function remove(page: Page) {
    if (
      !window.confirm(
        `Hapus halaman “${page.translations[0]?.title ?? page.key}” beserta seluruh terjemahannya?`,
      )
    )
      return;
    setPending(true);
    try {
      const response = await fetch(`/api/pages/${page.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) setMessage(data.error ?? "Halaman gagal dihapus.");
      else {
        setPages((current) => current.filter((item) => item.id !== page.id));
        if (selected?.id === page.id) setSelected(null);
        setMessage(publicSaveFeedback(data, "Halaman dihapus."));
      }
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  function setSection(index: number, update: (section: PageSection) => PageSection) {
    setSections((current) =>
      current.map((section, itemIndex) => (itemIndex === index ? update(section) : section)),
    );
  }
  function reorder(index: number, delta: number) {
    setSections((current) => {
      const next = [...current];
      const target = index + delta;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }
  function addSection(type: SectionType) {
    setSections((current) => [
      ...current,
      { type, data: structuredClone(definitions[type].defaults), visible: true },
    ]);
    setAddSectionOpen(false);
    setSaveStatus("Section ditambahkan. Simpan draft untuk menerapkan perubahan.");
  }
  function duplicateSection(index: number) {
    setSections((current) => {
      const copy = structuredClone(current[index]);
      if (!copy) return current;
      const next = [...current];
      next.splice(index + 1, 0, copy);
      return next;
    });
  }

  return (
    <>
      <section className="panel page-builder-panel">
        {canCreate && (
          <form className="page-create-form" onSubmit={create}>
            <label>
              Key halaman
              <input name="key" placeholder="about-galung" required />
            </label>
            <label>
              Judul awal
              <input name="title" placeholder="Tentang Galung" required />
            </label>
            <label>
              Slug
              <input name="slug" placeholder="tentang-galung" />
            </label>
            <label>
              Bahasa
              <select name="locale" defaultValue="id">
                <option value="id">Indonesia</option>
                <option value="en">English</option>
              </select>
            </label>
            <button
              className="button button-primary"
              disabled={pending}
              aria-busy={pending || undefined}
            >
              {pending && <span className="button-spinner" aria-hidden="true" />}
              {pending ? "Menyimpan…" : "Buat draft"}
            </button>
          </form>
        )}
        {message && (
          <p className="form-notice" role="status">
            {message}
          </p>
        )}
        {pages.length ? (
          pages.map((page) => (
            <div className="page-list-row" key={page.id}>
              <div className="page-list-main">
                <strong>{page.translations[0]?.title ?? page.key}</strong>
                <small>
                  /{page.translations.map((item) => `${item.locale}/${item.slug}`).join(" · ")} ·{" "}
                  {page.status} · Diubah {new Date(page.updatedAt).toLocaleDateString("id-ID")}
                </small>
              </div>
              <div className="page-list-actions">
                {canUpdate && (
                  <button className="text-button" onClick={() => edit(page)}>
                    Edit
                  </button>
                )}
                {page.translations.map((translation) => (
                  <a
                    className="text-button"
                    key={translation.locale}
                    href={`/preview/${page.id}?locale=${translation.locale}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Preview {translation.locale.toUpperCase()}
                  </a>
                ))}
                {canPublish && (
                  <label className="page-status-control">
                    Status
                    <select
                      value={page.status}
                      disabled={pending}
                      onChange={(event) => changeStatus(page, event.target.value as PageStatus)}
                    >
                      <option value="DRAFT">Draft</option>
                      <option value="IN_REVIEW">Dalam review</option>
                      <option value="APPROVED">Disetujui</option>
                      <option value="PUBLISHED">Published</option>
                      <option value="ARCHIVED">Archived</option>
                    </select>
                  </label>
                )}
                {canDelete && (
                  <button
                    className="text-button danger"
                    disabled={pending}
                    onClick={() => remove(page)}
                  >
                    Hapus
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="empty-state">
            <p>Belum ada halaman.</p>
            <small>
              {canCreate
                ? "Buat halaman pertama untuk memulai."
                : "Belum ada halaman yang dapat dikelola."}
            </small>
          </div>
        )}
      </section>
      {selected && (
        <form className="panel page-editor" onSubmit={save}>
          <div className="page-editor-heading">
            <div>
              <p className="eyebrow">PAGE BUILDER</p>
              <h2>{title || selected.key}</h2>
              <span className={`page-editor-status status-${selected.status.toLowerCase()}`}>
                {selected.status.replace("_", " ")}
              </span>
            </div>
            <div className="page-editor-toolbar">
              <a
                className="button button-secondary"
                href={`/preview/${selected.id}?locale=${locale}`}
                target="_blank"
                rel="noreferrer"
              >
                Preview
              </a>
              <label className="page-language-select">
                Bahasa
                <select
                  value={locale}
                  onChange={(event) => edit(selected, event.target.value as "id" | "en")}
                >
                  <option value="id">Indonesia</option>
                  <option value="en">English</option>
                </select>
              </label>
            </div>
          </div>
          {!translationFor(selected, locale) && (
            <p className="form-notice">
              Terjemahan {locale === "id" ? "Indonesia" : "English"} belum ada. Lengkapi judul dan
              slug untuk membuatnya.
            </p>
          )}
          <div className="page-editor-tabs" role="tablist" aria-label="Pengaturan halaman">
            {(["sections", "seo", "settings"] as const).map((tab, index) => (
              <button
                id={`page-tab-${tab}`}
                key={tab}
                type="button"
                role="tab"
                aria-controls={`page-panel-${tab}`}
                aria-selected={activeTab === tab}
                tabIndex={activeTab === tab ? 0 : -1}
                className={activeTab === tab ? "page-editor-tab-active" : ""}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                  event.preventDefault();
                  const nextIndex = (index + (event.key === "ArrowRight" ? 1 : 2)) % 3;
                  const nextTab = (["sections", "seo", "settings"] as const)[nextIndex];
                  setActiveTab(nextTab);
                  document.getElementById(`page-tab-${nextTab}`)?.focus();
                }}
                onClick={() => setActiveTab(tab)}
              >
                {tab === "sections" ? "Sections" : tab === "seo" ? "SEO" : "Settings"}
              </button>
            ))}
          </div>
          {activeTab === "settings" && (
            <section
              id="page-panel-settings"
              className="page-editor-tab-panel"
              role="tabpanel"
              aria-labelledby="page-tab-settings"
              tabIndex={0}
            >
              <div className="page-meta-fields">
                <label>
                  Page title
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    required
                  />
                </label>
                <label>
                  Page slug
                  <input value={slug} onChange={(event) => setSlug(event.target.value)} required />
                </label>
                <label>
                  Language
                  <select
                    value={locale}
                    onChange={(event) => edit(selected, event.target.value as "id" | "en")}
                  >
                    <option value="id">Bahasa Indonesia</option>
                    <option value="en">English</option>
                  </select>
                </label>
                <label>
                  Status
                  <select
                    value={selected.status}
                    disabled={!canPublish || pending}
                    onChange={(event) =>
                      void changeStatus(selected, event.target.value as PageStatus)
                    }
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="IN_REVIEW">In review</option>
                    <option value="APPROVED">Approved</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </label>
                <label>
                  Publikasi bahasa ini
                  <input
                    type="checkbox"
                    checked={isPublished}
                    disabled={!canPublish || pending}
                    onChange={(event) => setIsPublished(event.target.checked)}
                  />
                </label>
              </div>
              <p className="field-help">
                Slug membentuk URL publik untuk bahasa yang dipilih. Perubahan status mengikuti
                permission publikasi akun.
              </p>
            </section>
          )}
          {activeTab === "seo" && (
            <section
              id="page-panel-seo"
              className="page-editor-tab-panel"
              role="tabpanel"
              aria-labelledby="page-tab-seo"
              tabIndex={0}
            >
              <div className="page-meta-fields">
                <label>
                  Page title
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    maxLength={200}
                    required
                  />
                  <span className="field-help">Judul halaman menjadi judul hasil pencarian.</span>
                </label>
                <label>
                  SEO title
                  <input
                    value={seoTitle}
                    onChange={(event) => setSeoTitle(event.target.value)}
                    maxLength={200}
                    placeholder={title}
                  />
                  <span className="field-help">{seoTitle.length}/200 karakter</span>
                </label>
                <label>
                  Meta description
                  <textarea
                    value={seoDescription}
                    onChange={(event) => setSeoDescription(event.target.value)}
                    rows={4}
                    maxLength={320}
                  />
                  <span className="field-help">{seoDescription.length}/320 karakter</span>
                </label>
              </div>
              <div className="seo-preview">
                <span>Pratinjau hasil pencarian</span>
                <strong>{seoTitle || title || "Judul halaman"}</strong>
                <code>
                  https://galung.id/{locale}/{slug || "slug-halaman"}
                </code>
                <p>
                  {seoDescription || description || "Deskripsi halaman akan ditampilkan di sini."}
                </p>
              </div>
            </section>
          )}
          {activeTab === "sections" && (
            <section
              id="page-panel-sections"
              className="page-editor-tab-panel"
              role="tabpanel"
              aria-labelledby="page-tab-sections"
              tabIndex={0}
            >
              <div className="section-builder-title">
                <div>
                  <h3>Susunan halaman</h3>
                  <p>Gunakan kontrol panah untuk mengatur urutan section.</p>
                </div>
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => setAddSectionOpen(true)}
                >
                  Tambah section
                </button>
              </div>
              {!sections.length && (
                <div className="empty-state">
                  <p>Belum ada section.</p>
                  <small>Tambahkan hero, konten, galeri, atau CTA untuk menyusun halaman.</small>
                </div>
              )}
              <div className="section-list">
                {sections.map((section, index) => (
                  <fieldset className="section-card" key={`${index}-${section.type}`}>
                    <legend className="visually-hidden">
                      {definitions[section.type]?.label ?? section.type}
                    </legend>
                    <div className="section-card-heading">
                      <span className="section-thumbnail" aria-hidden="true">
                        {section.type === "hero"
                          ? "▰"
                          : section.type.includes("image")
                            ? "▧"
                            : section.type === "cta"
                              ? "↗"
                              : "▤"}
                      </span>
                      <div>
                        <strong>{definitions[section.type]?.label ?? section.type}</strong>
                        <small>
                          {typeof section.data.heading === "string"
                            ? section.data.heading
                            : "Konten section"}
                        </small>
                      </div>
                      <span className="section-order">{String(index + 1).padStart(2, "0")}</span>
                      <div className="section-card-actions">
                        <button
                          type="button"
                          aria-label={`${section.visible === false ? "Tampilkan" : "Sembunyikan"} ${definitions[section.type]?.label}`}
                          aria-pressed={section.visible !== false}
                          onClick={() =>
                            setSection(index, (current) => ({
                              ...current,
                              visible: current.visible === false,
                            }))
                          }
                        >
                          {section.visible === false ? "Tampilkan" : "Sembunyikan"}
                        </button>
                        <button
                          type="button"
                          aria-label={`Duplikat ${definitions[section.type]?.label}`}
                          onClick={() => duplicateSection(index)}
                        >
                          Duplikat
                        </button>
                        <button
                          type="button"
                          onClick={() => reorder(index, -1)}
                          disabled={index === 0}
                          aria-label={`Pindahkan ${definitions[section.type]?.label} ke atas`}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => reorder(index, 1)}
                          disabled={index === sections.length - 1}
                          aria-label={`Pindahkan ${definitions[section.type]?.label} ke bawah`}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() =>
                            setSections((current) =>
                              current.filter((_, itemIndex) => index !== itemIndex),
                            )
                          }
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                    <details className="section-card-details">
                      <summary>Edit konten section</summary>
                      <div className="section-fields">
                        {(definitions[section.type]?.fields ?? []).map((field) => {
                          const value = section.data[field.key];
                          if (field.kind === "list") {
                            const items = Array.isArray(value)
                              ? (value as Record<string, string>[])
                              : [];
                            return (
                              <div className="section-list-field" key={field.key}>
                                <strong>{field.label}</strong>
                                {items.map((item, itemIndex) => (
                                  <div className="section-list-item" key={itemIndex}>
                                    {field.itemFields?.map((child) => (
                                      <label key={child.key}>
                                        {child.label}
                                        <input
                                          value={item[child.key] ?? ""}
                                          onChange={(event) =>
                                            setSection(index, (current) => {
                                              const nextItems = [
                                                ...((current.data[field.key] as Record<
                                                  string,
                                                  string
                                                >[]) ?? []),
                                              ];
                                              nextItems[itemIndex] = {
                                                ...nextItems[itemIndex],
                                                [child.key]: event.target.value,
                                              };
                                              return {
                                                ...current,
                                                data: { ...current.data, [field.key]: nextItems },
                                              };
                                            })
                                          }
                                        />
                                      </label>
                                    ))}
                                    <button
                                      type="button"
                                      className="danger"
                                      onClick={() =>
                                        setSection(index, (current) => ({
                                          ...current,
                                          data: {
                                            ...current.data,
                                            [field.key]: items.filter(
                                              (_, item) => item !== itemIndex,
                                            ),
                                          },
                                        }))
                                      }
                                    >
                                      Hapus
                                    </button>
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  className="text-button"
                                  onClick={() =>
                                    setSection(index, (current) => ({
                                      ...current,
                                      data: {
                                        ...current.data,
                                        [field.key]: [
                                          ...items,
                                          Object.fromEntries(
                                            (field.itemFields ?? []).map((item) => [item.key, ""]),
                                          ),
                                        ],
                                      },
                                    }))
                                  }
                                >
                                  + Tambah {field.label.toLowerCase()}
                                </button>
                              </div>
                            );
                          }
                          const valueText =
                            typeof value === "string" || typeof value === "number"
                              ? String(value)
                              : "";
                          return (
                            <label key={field.key}>
                              {field.label}
                              {field.kind === "textarea" ? (
                                <textarea
                                  value={valueText}
                                  rows={4}
                                  onChange={(event) =>
                                    setSection(index, (current) => ({
                                      ...current,
                                      data: { ...current.data, [field.key]: event.target.value },
                                    }))
                                  }
                                />
                              ) : (
                                <input
                                  type={
                                    field.kind === "number"
                                      ? "number"
                                      : field.kind === "url" || field.kind === "image"
                                        ? "url"
                                        : "text"
                                  }
                                  value={valueText}
                                  onChange={(event) =>
                                    setSection(index, (current) => ({
                                      ...current,
                                      data: {
                                        ...current.data,
                                        [field.key]:
                                          field.kind === "number"
                                            ? Number(event.target.value)
                                            : event.target.value,
                                      },
                                    }))
                                  }
                                />
                              )}
                            </label>
                          );
                        })}
                      </div>
                    </details>
                  </fieldset>
                ))}
              </div>
            </section>
          )}
          {message && (
            <p className="form-notice" role="status">
              {message}
            </p>
          )}
          <div className="page-editor-footer">
            <span role="status" aria-live="polite">
              {saveStatus}
            </span>
            <button
              className="button button-primary"
              disabled={pending || !canUpdate}
              aria-busy={pending || undefined}
            >
              {pending && <span className="button-spinner" aria-hidden="true" />}
              {pending ? "Menyimpan…" : "Simpan draft"}
            </button>
          </div>
        </form>
      )}
      {addSectionOpen && (
        <div className="section-picker-backdrop" onClick={() => setAddSectionOpen(false)}>
          <section
            className="section-picker"
            role="dialog"
            aria-modal="true"
            aria-labelledby="section-picker-title"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={trapPickerFocus}
          >
            <div className="section-picker-heading">
              <div>
                <p className="eyebrow">PAGE BUILDER</p>
                <h2 id="section-picker-title">Pilih section</h2>
              </div>
              <button
                type="button"
                ref={sectionPickerClose}
                className="icon-button"
                aria-label="Tutup pilihan section"
                onClick={() => setAddSectionOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="section-picker-grid">
              {SECTION_TYPES.map((type) => (
                <button
                  type="button"
                  className="section-picker-option"
                  key={type}
                  onClick={() => addSection(type)}
                >
                  <strong>{definitions[type].label}</strong>
                  <span>
                    {type === "hero"
                      ? "Judul utama, deskripsi, gambar, dan tombol."
                      : type === "rich-text"
                        ? "Susun konten dalam beberapa paragraf."
                        : type === "image-gallery"
                          ? "Tampilkan kumpulan gambar."
                          : `Tambahkan blok ${definitions[type].label.toLocaleLowerCase()} ke halaman.`}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
