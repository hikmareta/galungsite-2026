"use client";

import { useState } from "react";
import { publicSaveFeedback } from "../lib/revalidation-message";
import { InlineMediaUpload } from "../components/inline-media-upload";

type Translation = {
  id?: string;
  locale: "id" | "en";
  title: string;
  slug: string;
  excerpt: string | null;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  isPublished?: boolean;
};
type Project = {
  id: string;
  status: string;
  category: string | null;
  year: number | null;
  coverImageId: string | null;
  translations: Translation[];
  gallery: Array<{
    mediaId: string;
    altText: string | null;
    caption: string | null;
    media: { id: string; filename: string; url: string | null; altText: string | null };
  }>;
};
type Media = { id: string; filename: string; altText: string | null };
type Draft = Omit<Translation, "id">;
const emptyTranslation = (locale: "id" | "en"): Draft => ({
  locale,
  title: "",
  slug: "",
  excerpt: "",
  description: "",
  seoTitle: "",
  seoDescription: "",
  isPublished: false,
});

export function PortfolioPanel({
  initialProjects,
  media,
  canCreate,
  canUpdate,
  canDelete,
  canPublish,
}: {
  initialProjects: Project[];
  media: Media[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canPublish: boolean;
}) {
  const [projects, setProjects] = useState(initialProjects);
  const [mediaItems, setMediaItems] = useState(media);
  const [active, setActive] = useState<Project | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [category, setCategory] = useState("");
  const [year, setYear] = useState("");
  const [coverImageId, setCoverImageId] = useState("");
  const [galleryIds, setGalleryIds] = useState<string[]>([]);
  const [status, setStatus] = useState("DRAFT");
  const [translations, setTranslations] = useState<Record<"id" | "en", Draft>>({
    id: emptyTranslation("id"),
    en: emptyTranslation("en"),
  });
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  function start(project?: Project) {
    setShowEditor(true);
    setActive(project ?? null);
    setCategory(project?.category ?? "");
    setYear(project?.year ? String(project.year) : "");
    setCoverImageId(project?.coverImageId ?? "");
    setGalleryIds(project?.gallery.map((image) => image.mediaId) ?? []);
    setStatus(project?.status ?? "DRAFT");
    const next = { id: emptyTranslation("id"), en: emptyTranslation("en") };
    project?.translations.forEach((item) => {
      next[item.locale] = {
        locale: item.locale,
        title: item.title,
        slug: item.slug,
        excerpt: item.excerpt ?? "",
        description: item.description ?? "",
        seoTitle: item.seoTitle ?? "",
        seoDescription: item.seoDescription ?? "",
        isPublished: item.isPublished,
      };
    });
    setTranslations(next);
    setMessage("");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active ? !canUpdate : !canCreate) return;
    setPending(true);
    setMessage("");
    const payload = {
      ...(active ? { id: active.id } : {}),
      category: category || null,
      year: year ? Number(year) : null,
      coverImageId: coverImageId || null,
      status,
      translations: (["id", "en"] as const)
        .map((locale) => translations[locale])
        .map((translation) =>
          canPublish ? translation : { ...translation, isPublished: undefined },
        )
        .filter((item) => item.title.trim() && item.slug.trim()),
      gallery: galleryIds.map((mediaId) => ({
        mediaId,
        altText: mediaItems.find((item) => item.id === mediaId)?.altText ?? "",
        caption: "",
      })),
    };
    try {
      const response = await fetch("/api/portfolio", {
        method: active ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) return setMessage(data.error ?? "Project gagal disimpan.");
      const project = data.project as Project;
      setProjects((current) =>
        active
          ? current.map((item) => (item.id === project.id ? project : item))
          : [project, ...current],
      );
      setActive(project);
      setShowEditor(true);
      setMessage(publicSaveFeedback(data, "Project portfolio tersimpan."));
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function changeStatus(project: Project, nextStatus: string) {
    const response = await fetch("/api/portfolio", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: project.id, status: nextStatus }),
    });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error ?? "Status gagal diubah.");
    setProjects((current) => current.map((item) => (item.id === project.id ? data.project : item)));
    if (active?.id === project.id) start(data.project);
    setMessage(
      publicSaveFeedback(
        data,
        nextStatus === "PUBLISHED" ? "Project dipublikasikan." : "Project dikembalikan ke draft.",
      ),
    );
  }

  async function remove(project: Project) {
    if (
      !canDelete ||
      !window.confirm(`Hapus project “${project.translations[0]?.title ?? "tanpa judul"}”?`)
    )
      return;
    const response = await fetch(`/api/portfolio?id=${encodeURIComponent(project.id)}`, {
      method: "DELETE",
    });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error ?? "Project gagal dihapus.");
    setProjects((current) => current.filter((item) => item.id !== project.id));
    if (active?.id === project.id) {
      setActive(null);
      setShowEditor(false);
    }
    setMessage(publicSaveFeedback(data, "Project dihapus."));
  }

  return (
    <div className="catalog-layout">
      <section className="panel catalog-list">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">PROJECTS</p>
            <h2>Portfolio</h2>
          </div>
          {canCreate && (
            <button type="button" className="button button-primary" onClick={() => start()}>
              Tambah project
            </button>
          )}
        </div>
        {message && (
          <p className="form-notice" role="status">
            {message}
          </p>
        )}
        {projects.length ? (
          projects.map((project) => (
            <article className="catalog-row" key={project.id}>
              <div>
                <strong>
                  {project.translations.find((item) => item.locale === "id")?.title ??
                    project.translations[0]?.title ??
                    "Tanpa judul"}
                </strong>
                <small>
                  {project.category ?? "Tanpa kategori"} · {project.year ?? "Tahun belum diisi"} ·{" "}
                  {project.status}
                </small>
              </div>
              <div className="catalog-actions">
                {canUpdate && (
                  <button type="button" className="text-button" onClick={() => start(project)}>
                    Edit
                  </button>
                )}
                {canPublish && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() =>
                      void changeStatus(
                        project,
                        project.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED",
                      )
                    }
                  >
                    {project.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    className="text-button danger"
                    onClick={() => void remove(project)}
                  >
                    Hapus
                  </button>
                )}
              </div>
            </article>
          ))
        ) : (
          <div className="empty-state">
            <p>Belum ada project portfolio.</p>
            <small>Tambahkan project untuk membangun halaman portfolio.</small>
          </div>
        )}
      </section>
      {showEditor && (
        <form className="panel catalog-editor" onSubmit={save}>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">PORTFOLIO EDITOR</p>
              <h2>{active ? "Edit project" : "Project baru"}</h2>
            </div>
            <div className="catalog-editor-heading-actions">
              <span className="badge">{status}</span>
              <button type="button" className="text-button" onClick={() => setShowEditor(false)}>
                Tutup
              </button>
            </div>
          </div>
          <label className="article-field">
            Kategori
            <input
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              maxLength={120}
              placeholder="Edukasi musik"
            />
          </label>
          <label className="article-field">
            Tahun
            <input
              type="number"
              min={1500}
              max={2200}
              value={year}
              onChange={(event) => setYear(event.target.value)}
            />
          </label>
          <label className="article-field">
            Cover image
            <select value={coverImageId} onChange={(event) => setCoverImageId(event.target.value)}>
              <option value="">Tanpa cover</option>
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
              setCoverImageId(uploaded.id);
            }}
            onError={setMessage}
          />
          <fieldset className="catalog-locale">
            <legend>Galeri media</legend>
            <div className="portfolio-media-choices">
              {mediaItems.map((item) => (
                <label key={item.id}>
                  <input
                    type="checkbox"
                    checked={galleryIds.includes(item.id)}
                    onChange={(event) =>
                      setGalleryIds((current) =>
                        event.target.checked
                          ? [...current, item.id]
                          : current.filter((id) => id !== item.id),
                      )
                    }
                  />
                  {item.altText || item.filename}
                </label>
              ))}
            </div>
            <small>Galeri diurutkan menurut pilihan. Maksimal 40 gambar.</small>
          </fieldset>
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
              {(
                ["title", "slug", "excerpt", "description", "seoTitle", "seoDescription"] as const
              ).map((field) => (
                <label className="article-field" key={field}>
                  {field === "title"
                    ? "Judul"
                    : field === "slug"
                      ? "Slug"
                      : field === "excerpt"
                        ? "Ringkasan"
                        : field === "description"
                          ? "Deskripsi"
                          : field === "seoTitle"
                            ? "SEO title"
                            : "SEO description"}
                  {field === "description" || field === "excerpt" ? (
                    <textarea
                      rows={field === "description" ? 5 : 2}
                      value={translations[locale][field] ?? ""}
                      onChange={(event) =>
                        setTranslations((current) => ({
                          ...current,
                          [locale]: { ...current[locale], [field]: event.target.value },
                        }))
                      }
                    />
                  ) : (
                    <input
                      required={locale === "id" && (field === "title" || field === "slug")}
                      value={translations[locale][field] ?? ""}
                      onChange={(event) =>
                        setTranslations((current) => ({
                          ...current,
                          [locale]: { ...current[locale], [field]: event.target.value },
                        }))
                      }
                    />
                  )}
                </label>
              ))}
            </fieldset>
          ))}
          {message && (
            <p className="form-notice" role="status">
              {message}
            </p>
          )}
          <button className="button button-primary" disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan project"}
          </button>
        </form>
      )}
    </div>
  );
}
