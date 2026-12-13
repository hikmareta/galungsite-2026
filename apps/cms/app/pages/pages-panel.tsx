"use client";

import { useState } from "react";
import { SECTION_TYPES, type PageSection, type SectionType } from "@galung/types";

type Translation = { id: string; locale: "id" | "en"; title: string; slug: string; description: string | null; sections: unknown };
type PageStatus = "DRAFT" | "IN_REVIEW" | "APPROVED" | "PUBLISHED" | "ARCHIVED";
type Page = { id: string; key: string; status: PageStatus; createdAt: string | Date; updatedAt: string | Date; publishedAt: string | Date | null; translations: Translation[] };
type InputKind = "text" | "textarea" | "url" | "image" | "number" | "list";
type Field = { key: string; label: string; kind?: InputKind; itemFields?: { key: string; label: string }[] };
const definitions: Record<SectionType, { label: string; defaults: Record<string, unknown>; fields: Field[] }> = {
  hero: { label: "Hero", defaults: { eyebrow: "", heading: "Judul utama", body: "", image: "", imageAlt: "", buttonLabel: "", buttonHref: "" }, fields: [{ key: "eyebrow", label: "Label kecil" }, { key: "heading", label: "Judul" }, { key: "body", label: "Deskripsi", kind: "textarea" }, { key: "image", label: "URL gambar", kind: "image" }, { key: "imageAlt", label: "Teks alternatif gambar" }, { key: "buttonLabel", label: "Teks tombol" }, { key: "buttonHref", label: "Tautan tombol", kind: "url" }] },
  "rich-text": { label: "Rich Text", defaults: { heading: "Judul", body: "" }, fields: [{ key: "heading", label: "Judul" }, { key: "body", label: "Isi (paragraf dipisahkan baris kosong)", kind: "textarea" }] },
  "image-text": { label: "Image and Text", defaults: { heading: "Judul", body: "", image: "", imageAlt: "", imagePosition: "left", buttonLabel: "", buttonHref: "" }, fields: [{ key: "heading", label: "Judul" }, { key: "body", label: "Isi", kind: "textarea" }, { key: "image", label: "URL gambar", kind: "image" }, { key: "imageAlt", label: "Teks alternatif" }, { key: "imagePosition", label: "Posisi gambar (left/right)" }, { key: "buttonLabel", label: "Teks tombol" }, { key: "buttonHref", label: "Tautan tombol", kind: "url" }] },
  "image-gallery": { label: "Image Gallery", defaults: { heading: "Galeri", images: [] }, fields: [{ key: "heading", label: "Judul" }, { key: "images", label: "Gambar", kind: "list", itemFields: [{ key: "src", label: "URL gambar" }, { key: "alt", label: "Teks alternatif" }] }] },
  "feature-cards": { label: "Feature Cards", defaults: { heading: "Fitur", cards: [{ title: "Fitur baru", body: "Deskripsi fitur" }] }, fields: [{ key: "heading", label: "Judul" }, { key: "cards", label: "Kartu fitur", kind: "list", itemFields: [{ key: "title", label: "Judul kartu" }, { key: "body", label: "Deskripsi" }] }] },
  statistics: { label: "Statistics", defaults: { heading: "Dampak", items: [{ value: "0", label: "Dampak" }] }, fields: [{ key: "heading", label: "Judul" }, { key: "items", label: "Statistik", kind: "list", itemFields: [{ key: "value", label: "Nilai" }, { key: "label", label: "Keterangan" }] }] },
  "video-embed": { label: "Video Embed", defaults: { heading: "Video", url: "" }, fields: [{ key: "heading", label: "Judul" }, { key: "url", label: "URL YouTube", kind: "url" }] },
  quote: { label: "Quote", defaults: { quote: "Kutipan", attribution: "Nama narasumber" }, fields: [{ key: "quote", label: "Kutipan", kind: "textarea" }, { key: "attribution", label: "Sumber" }] },
  cta: { label: "CTA", defaults: { heading: "Ayo mulai", body: "", buttonLabel: "Hubungi kami", buttonHref: "/contact" }, fields: [{ key: "heading", label: "Judul" }, { key: "body", label: "Deskripsi", kind: "textarea" }, { key: "buttonLabel", label: "Teks tombol" }, { key: "buttonHref", label: "Tautan tombol", kind: "url" }] },
  "article-listing": { label: "Article Listing", defaults: { heading: "Artikel terbaru", count: 6 }, fields: [{ key: "heading", label: "Judul" }, { key: "count", label: "Jumlah artikel", kind: "number" }] },
  faq: { label: "FAQ", defaults: { heading: "Pertanyaan umum", items: [{ question: "Pertanyaan", answer: "Jawaban" }] }, fields: [{ key: "heading", label: "Judul" }, { key: "items", label: "Daftar FAQ", kind: "list", itemFields: [{ key: "question", label: "Pertanyaan" }, { key: "answer", label: "Jawaban" }] }] },
  "team-profile": { label: "Team Profile", defaults: { heading: "Tim", members: [{ name: "Nama", role: "Peran", bio: "Profil", image: "", imageAlt: "" }] }, fields: [{ key: "heading", label: "Judul" }, { key: "members", label: "Anggota tim", kind: "list", itemFields: [{ key: "name", label: "Nama" }, { key: "role", label: "Peran" }, { key: "bio", label: "Profil singkat" }, { key: "image", label: "URL foto" }, { key: "imageAlt", label: "Teks alternatif foto" }] }] },
};

function translationFor(page: Page | null, locale: "id" | "en") {
  return page?.translations.find((item) => item.locale === locale);
}

export function PagesPanel({ initialPages, canCreate, canUpdate, canDelete, canPublish }: { initialPages: Page[]; canCreate: boolean; canUpdate: boolean; canDelete: boolean; canPublish: boolean }) {
  const [pages, setPages] = useState(initialPages);
  const [selected, setSelected] = useState<Page | null>(null);
  const [locale, setLocale] = useState<"id" | "en">("id");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [sections, setSections] = useState<PageSection[]>([]);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  function edit(page: Page, language: "id" | "en" = "id") {
    const translation = translationFor(page, language);
    setSelected(page);
    setLocale(language);
    setTitle(translation?.title ?? "");
    setSlug(translation?.slug ?? "");
    setDescription(translation?.description ?? "");
    setSections((Array.isArray(translation?.sections) ? translation?.sections : []) as PageSection[]);
    setMessage("");
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true); setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/pages", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: form.get("key"), title: form.get("title"), slug: form.get("slug"), locale: form.get("locale") }) });
      const data = await response.json();
      if (!response.ok) setMessage(data.error ?? "Gagal membuat halaman.");
      else { setPages((current) => [data.page, ...current]); setMessage("Halaman dibuat sebagai draft."); formElement.reset(); }
    } catch { setMessage("Layanan tidak tersedia. Coba lagi."); }
    finally { setPending(false); }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setPending(true); setMessage("");
    try {
      const response = await fetch(`/api/pages/${selected.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ locale, title, slug, description, sections }) });
      const data = await response.json();
      if (!response.ok) setMessage(data.error ?? "Gagal menyimpan halaman.");
      else {
        setPages((current) => current.map((page) => page.id === selected.id ? data.page : page));
        setSelected(data.page);
        setMessage(data.version ? `Tersimpan sebagai revisi ${data.version}.` : "Terjemahan baru berhasil dibuat.");
      }
    } catch { setMessage("Layanan tidak tersedia. Coba lagi."); }
    finally { setPending(false); }
  }

  async function changeStatus(page: Page, status: PageStatus) {
    setPending(true); setMessage("");
    try {
      const response = await fetch(`/api/pages/${page.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) });
      const data = await response.json();
      if (!response.ok) setMessage(data.error ?? "Status gagal diubah.");
      else { setPages((current) => current.map((item) => item.id === page.id ? data.page : item)); if (selected?.id === page.id) setSelected(data.page); setMessage(status === "PUBLISHED" ? "Halaman dipublikasikan." : "Halaman dikembalikan ke draft."); }
    } catch { setMessage("Layanan tidak tersedia. Coba lagi."); }
    finally { setPending(false); }
  }

  async function remove(page: Page) {
    if (!window.confirm(`Hapus halaman “${page.translations[0]?.title ?? page.key}” beserta seluruh terjemahannya?`)) return;
    setPending(true);
    try {
      const response = await fetch(`/api/pages/${page.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) setMessage(data.error ?? "Halaman gagal dihapus.");
      else { setPages((current) => current.filter((item) => item.id !== page.id)); if (selected?.id === page.id) setSelected(null); setMessage("Halaman dihapus."); }
    } catch { setMessage("Layanan tidak tersedia. Coba lagi."); }
    finally { setPending(false); }
  }

  function setSection(index: number, update: (section: PageSection) => PageSection) {
    setSections((current) => current.map((section, itemIndex) => itemIndex === index ? update(section) : section));
  }
  function reorder(index: number, delta: number) {
    setSections((current) => { const next = [...current]; const target = index + delta; if (target < 0 || target >= next.length) return current; [next[index], next[target]] = [next[target], next[index]]; return next; });
  }
  function addSection(type: SectionType) {
    setSections((current) => [...current, { type, data: structuredClone(definitions[type].defaults) }]);
  }

  return <>
    <section className="panel page-builder-panel">
      {canCreate && <form className="page-create-form" onSubmit={create}>
        <label>Key halaman<input name="key" placeholder="about-galung" required /></label>
        <label>Judul awal<input name="title" placeholder="Tentang Galung" required /></label>
        <label>Slug<input name="slug" placeholder="tentang-galung" /></label>
        <label>Bahasa<select name="locale" defaultValue="id"><option value="id">Indonesia</option><option value="en">English</option></select></label>
        <button className="button button-primary" disabled={pending}>Buat draft</button>
      </form>}
      {message && <p className="form-notice" role="status">{message}</p>}
      {pages.length ? pages.map((page) => <div className="page-list-row" key={page.id}>
        <div className="page-list-main"><strong>{page.translations[0]?.title ?? page.key}</strong><small>/{page.translations.map((item) => `${item.locale}/${item.slug}`).join(" · ")} · {page.status} · Diubah {new Date(page.updatedAt).toLocaleDateString()}</small></div>
        <div className="page-list-actions">
          {canUpdate && <button className="text-button" onClick={() => edit(page)}>Edit</button>}
          {page.translations.map((translation) => <a className="text-button" key={translation.locale} href={`/preview/${page.id}?locale=${translation.locale}`} target="_blank" rel="noreferrer">Preview {translation.locale.toUpperCase()}</a>)}
          {canPublish && <label className="page-status-control">Status<select value={page.status} disabled={pending} onChange={(event) => changeStatus(page, event.target.value as PageStatus)}><option value="DRAFT">Draft</option><option value="IN_REVIEW">Dalam review</option><option value="APPROVED">Disetujui</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option></select></label>}
          {canDelete && <button className="text-button danger" disabled={pending} onClick={() => remove(page)}>Hapus</button>}
        </div>
      </div>) : <div className="empty-state"><p>Belum ada halaman.</p><small>{canCreate ? "Buat halaman pertama untuk memulai." : "Belum ada halaman yang dapat dikelola."}</small></div>}
    </section>
    {selected && <form className="panel page-editor" onSubmit={save}>
      <div className="page-editor-heading"><div><p className="eyebrow">PAGE BUILDER</p><h2>{title || selected.key}</h2></div><label>Bahasa<select value={locale} onChange={(event) => edit(selected, event.target.value as "id" | "en")}><option value="id">Indonesia</option><option value="en">English</option></select></label></div>
      {!translationFor(selected, locale) && <p className="form-notice">Terjemahan {locale === "id" ? "Indonesia" : "English"} belum ada. Lengkapi judul dan slug untuk membuatnya.</p>}
      <div className="page-meta-fields"><label>Judul<input value={title} onChange={(event) => setTitle(event.target.value)} required /></label><label>Slug<input value={slug} onChange={(event) => setSlug(event.target.value)} required /></label><label>Deskripsi SEO<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={2} /></label></div>
      <div className="section-builder-title"><div><h3>Sections</h3><p>Tambahkan blok, isi kolom, lalu susun urutannya.</p></div><label>Tambah section<select value="" onChange={(event) => { if (event.target.value) addSection(event.target.value as SectionType); }}><option value="">Pilih jenis section</option>{SECTION_TYPES.map((type) => <option key={type} value={type}>{definitions[type].label}</option>)}</select></label></div>
      {!sections.length && <div className="empty-state"><p>Belum ada section.</p></div>}
      <div className="section-list">{sections.map((section, index) => <fieldset className="section-card" key={`${index}-${section.type}`}><legend>{definitions[section.type]?.label ?? section.type}</legend>
        <div className="section-card-actions"><button type="button" onClick={() => reorder(index, -1)} disabled={index === 0} aria-label="Pindah ke atas">↑</button><button type="button" onClick={() => reorder(index, 1)} disabled={index === sections.length - 1} aria-label="Pindah ke bawah">↓</button><button type="button" className="danger" onClick={() => setSections((current) => current.filter((_, itemIndex) => index !== itemIndex))}>Hapus section</button></div>
        <div className="section-fields">{(definitions[section.type]?.fields ?? []).map((field) => {
          const value = section.data[field.key];
          if (field.kind === "list") {
            const items = Array.isArray(value) ? value as Record<string, string>[] : [];
            return <div className="section-list-field" key={field.key}><strong>{field.label}</strong>{items.map((item, itemIndex) => <div className="section-list-item" key={itemIndex}>{field.itemFields?.map((child) => <label key={child.key}>{child.label}<input value={item[child.key] ?? ""} onChange={(event) => setSection(index, (current) => { const nextItems = [...((current.data[field.key] as Record<string, string>[]) ?? [])]; nextItems[itemIndex] = { ...nextItems[itemIndex], [child.key]: event.target.value }; return { ...current, data: { ...current.data, [field.key]: nextItems } }; })} /></label>)}<button type="button" className="danger" onClick={() => setSection(index, (current) => ({ ...current, data: { ...current.data, [field.key]: items.filter((_, item) => item !== itemIndex) } }))}>Hapus</button></div>)}<button type="button" className="text-button" onClick={() => setSection(index, (current) => ({ ...current, data: { ...current.data, [field.key]: [...items, Object.fromEntries((field.itemFields ?? []).map((item) => [item.key, ""]))] } }))}>+ Tambah {field.label.toLowerCase()}</button></div>;
          }
          const valueText = typeof value === "string" || typeof value === "number" ? String(value) : "";
          return <label key={field.key}>{field.label}{field.kind === "textarea" ? <textarea value={valueText} rows={4} onChange={(event) => setSection(index, (current) => ({ ...current, data: { ...current.data, [field.key]: event.target.value } }))} /> : <input type={field.kind === "number" ? "number" : field.kind === "url" || field.kind === "image" ? "url" : "text"} value={valueText} onChange={(event) => setSection(index, (current) => ({ ...current, data: { ...current.data, [field.key]: field.kind === "number" ? Number(event.target.value) : event.target.value } }))} />}</label>;
        })}</div>
      </fieldset>)}</div>
      <div className="page-editor-footer"><span>Draft terakhir disimpan {new Date(selected.updatedAt).toLocaleString()}</span><button className="button button-primary" disabled={pending}>{pending ? "Menyimpan…" : "Simpan halaman"}</button></div>
    </form>}
  </>;
}
