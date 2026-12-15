"use client";

/* eslint-disable @next/next/no-img-element -- Supabase object URLs are runtime-configured and can be private signed URLs. */
import { useEffect, useRef, useState } from "react";

type Folder = {
  id: string;
  name: string;
  parentId: string | null;
  _count?: { media: number; children: number };
};
type Media = {
  id: string;
  filename: string;
  originalFilename: string;
  url: string | null;
  mimeType: string;
  size: number;
  altText: string | null;
  caption: string | null;
  createdAt: string;
  bucket: string;
  folderId: string | null;
  uploader?: { name: string } | null;
  folder?: Folder | null;
};

export function MediaLibraryPanel({
  initialMedia,
  initialFolders,
  initialPreview = {},
}: {
  initialMedia: Media[];
  initialFolders: Folder[];
  initialPreview?: Record<string, string>;
}) {
  const [media, setMedia] = useState(initialMedia);
  const [folders, setFolders] = useState(initialFolders);
  const [folderId, setFolderId] = useState("");
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<Record<string, string>>(initialPreview);
  const [search, setSearch] = useState("");
  const [mediaType, setMediaType] = useState<"all" | "image" | "pdf">("all");
  const [selected, setSelected] = useState<Media | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [uploadOpen, setUploadOpen] = useState(false);
  const selectedId = selected?.id;
  const [pending, setPending] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const closeDrawerButton = useRef<HTMLButtonElement>(null);
  const closeUploadButton = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!selectedId && !uploadOpen) {
      previousFocus.current?.focus();
      return;
    }
    previousFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    (selectedId ? closeDrawerButton.current : closeUploadButton.current)?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSelected(null);
      setUploadOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [selectedId, uploadOpen]);

  function trapDialogFocus(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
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

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setUploadProgress(0);
    setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    if (folderId) form.set("folderId", folderId);
    try {
      const { response, data } = await new Promise<{
        response: { ok: boolean };
        data: Record<string, unknown>;
      }>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", "/api/media");
        request.upload.addEventListener("progress", (progressEvent) => {
          if (progressEvent.lengthComputable) {
            setUploadProgress(
              Math.min(100, Math.round((progressEvent.loaded / progressEvent.total) * 100)),
            );
          } else {
            setUploadProgress(null);
          }
        });
        request.addEventListener("load", () => {
          try {
            resolve({
              response: { ok: request.status >= 200 && request.status < 300 },
              data: JSON.parse(request.responseText) as Record<string, unknown>,
            });
          } catch {
            reject(new Error("Respons upload tidak valid."));
          }
        });
        request.addEventListener("error", () => reject(new Error("Upload gagal.")));
        request.addEventListener("abort", () => reject(new Error("Upload dibatalkan.")));
        request.send(form);
      });
      if (!response.ok)
        return setMessage(typeof data.error === "string" ? data.error : "Upload gagal.");
      const uploadedMedia = data.media as Omit<Media, "uploader" | "folder">;
      const nextMedia = {
        ...uploadedMedia,
        uploader: { name: "Anda" },
        folder: folders.find((folder) => folder.id === folderId) ?? null,
      } as Media;
      setMedia((current) => [nextMedia, ...current]);
      setSelected(nextMedia);
      setUploadOpen(false);
      setMessage("Media berhasil diunggah.");
      formElement.reset();
    } catch {
      setMessage("Layanan upload tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
      setUploadProgress(null);
    }
  }
  async function createFolder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const response = await fetch("/api/media/folders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: form.get("name"), parentId: form.get("parentId") || null }),
    });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error ?? "Folder gagal dibuat.");
    formElement.reset();
    setFolders((current) => [...current, data.folder]);
    setMessage("Folder dibuat.");
  }
  async function updateMetadata(item: Media, field: "altText" | "caption", value: string) {
    const response = await fetch(`/api/media/${item.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error ?? "Metadata gagal diperbarui.");
    setMedia((current) =>
      current.map((entry) => (entry.id === item.id ? { ...entry, [field]: value || null } : entry)),
    );
    setMessage("Metadata media tersimpan.");
  }
  async function move(item: Media, nextFolderId: string) {
    const response = await fetch(`/api/media/${item.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ folderId: nextFolderId || null }),
    });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error ?? "Media gagal dipindahkan.");
    setMedia((current) =>
      current.map((entry) =>
        entry.id === item.id
          ? {
              ...entry,
              folderId: nextFolderId || null,
              folder: folders.find((folder) => folder.id === nextFolderId) ?? null,
            }
          : entry,
      ),
    );
  }
  async function remove(item: Media) {
    if (!window.confirm(`Hapus file ${item.originalFilename}?`)) return;
    const response = await fetch(`/api/media/${item.id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error ?? "Media gagal dihapus.");
    setMedia((current) => current.filter((entry) => entry.id !== item.id));
    setSelectedIds((current) => {
      const next = new Set(current);
      next.delete(item.id);
      return next;
    });
    if (selected?.id === item.id) setSelected(null);
    setMessage("Media dihapus dari storage.");
  }
  async function removeSelected() {
    const items = media.filter((item) => selectedIds.has(item.id));
    if (!items.length || !window.confirm(`Hapus ${items.length} file terpilih dari storage?`))
      return;
    setPending(true);
    let removed = 0;
    try {
      for (const item of items) {
        const response = await fetch(`/api/media/${item.id}`, { method: "DELETE" });
        const data = await response.json();
        if (!response.ok) {
          setMessage(`${removed} file dihapus. ${data.error ?? "File berikutnya gagal dihapus."}`);
          break;
        }
        removed += 1;
      }
      if (removed) {
        const deletedIds = new Set(items.slice(0, removed).map((item) => item.id));
        setMedia((current) => current.filter((item) => !deletedIds.has(item.id)));
        setSelectedIds((current) => {
          const next = new Set(current);
          deletedIds.forEach((id) => next.delete(id));
          return next;
        });
      }
      if (removed === items.length) setMessage(`${removed} file dihapus dari storage.`);
    } catch {
      setMessage(`${removed} file dihapus. Layanan tidak tersedia untuk file berikutnya.`);
    } finally {
      setPending(false);
    }
  }
  async function showPreview(item: Media) {
    if (item.bucket === "public-media" && item.url)
      return setPreview((current) => ({ ...current, [item.id]: item.url! }));
    const response = await fetch(`/api/media/${item.id}`);
    const data = await response.json();
    if (!response.ok) return setMessage(data.error ?? "Preview tidak tersedia.");
    setPreview((current) => ({ ...current, [item.id]: data.url }));
  }
  async function copyUrl(item: Media) {
    let url = item.url;
    if (item.bucket !== "public-media") {
      if (preview[item.id]) {
        url = preview[item.id];
      } else {
        const response = await fetch(`/api/media/${item.id}`);
        const data = await response.json();
        if (!response.ok) return setMessage(data.error ?? "URL media tidak tersedia.");
        url = data.url;
        setPreview((current) => ({ ...current, [item.id]: data.url }));
      }
    }
    if (!url) return setMessage("URL media belum tersedia.");
    try {
      await navigator.clipboard.writeText(url);
      setMessage("URL media disalin.");
    } catch {
      setMessage("Clipboard tidak tersedia pada browser ini.");
    }
  }
  const visibleMedia = media.filter((item) => {
    const matchesFolder = !folderId || item.folderId === folderId;
    const matchesType =
      mediaType === "all" ||
      (mediaType === "image" && item.mimeType.startsWith("image/")) ||
      (mediaType === "pdf" && item.mimeType === "application/pdf");
    const searchable =
      `${item.originalFilename} ${item.altText ?? ""} ${item.caption ?? ""}`.toLocaleLowerCase();
    return matchesFolder && matchesType && searchable.includes(search.trim().toLocaleLowerCase());
  });
  return (
    <div className="media-library">
      <div className="media-library-header">
        <div>
          <p className="eyebrow">ASSET LIBRARY</p>
          <h2>Media Library</h2>
          <p className="muted">Cari, tinjau, dan kelola aset website Galung.</p>
        </div>
        <button
          type="button"
          className="button button-primary media-upload-trigger"
          onClick={() => setUploadOpen(true)}
        >
          <span aria-hidden="true">↑</span> Upload media
        </button>
      </div>
      <div className="media-library-toolbar panel">
        <label className="media-search">
          <span aria-hidden="true">⌕</span>
          <span className="visually-hidden">Cari media</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama file, alt text, caption…"
          />
        </label>
        <label>
          <span className="visually-hidden">Filter jenis media</span>
          <select
            value={mediaType}
            onChange={(event) => setMediaType(event.target.value as typeof mediaType)}
          >
            <option value="all">Semua jenis</option>
            <option value="image">Gambar</option>
            <option value="pdf">PDF</option>
          </select>
        </label>
        <label>
          <span className="visually-hidden">Filter folder</span>
          <select value={folderId} onChange={(event) => setFolderId(event.target.value)}>
            <option value="">Semua folder</option>
            {folders.map((folder) => (
              <option value={folder.id} key={folder.id}>
                {folder.name}
              </option>
            ))}
          </select>
        </label>
        <span className="media-count">{visibleMedia.length} file</span>
      </div>
      <div className="media-selection-toolbar" aria-label="Aksi pilihan media">
        <label>
          <input
            type="checkbox"
            checked={
              visibleMedia.length > 0 && visibleMedia.every((item) => selectedIds.has(item.id))
            }
            onChange={(event) =>
              setSelectedIds((current) => {
                const next = new Set(current);
                visibleMedia.forEach((item) =>
                  event.target.checked ? next.add(item.id) : next.delete(item.id),
                );
                return next;
              })
            }
          />
          Pilih semua yang terlihat
        </label>
        <span>{selectedIds.size} dipilih</span>
        <button
          type="button"
          className="button button-danger"
          disabled={!selectedIds.size || pending}
          onClick={() => void removeSelected()}
        >
          Hapus pilihan
        </button>
      </div>
      <div className="panel media-folder-panel">
        <h2>Folder</h2>
        <form className="folder-create" onSubmit={createFolder}>
          <label>
            Nama folder
            <input name="name" maxLength={80} required />
          </label>
          <label>
            Folder induk
            <select name="parentId">
              <option value="">Root</option>
              {folders.map((folder) => (
                <option value={folder.id} key={folder.id}>
                  {folder.name}
                </option>
              ))}
            </select>
          </label>
          <button className="button button-primary">Buat folder</button>
        </form>
        <div className="folder-list">
          <button className={!folderId ? "folder-active" : ""} onClick={() => setFolderId("")}>
            Semua media
          </button>
          {folders.map((folder) => (
            <div key={folder.id} className="folder-row">
              <button
                className={folderId === folder.id ? "folder-active" : ""}
                onClick={() => setFolderId(folder.id)}
              >
                {folder.name} <small>{folder._count?.media ?? 0}</small>
              </button>
              <button
                className="text-button danger"
                aria-label={`Hapus folder ${folder.name}`}
                onClick={async () => {
                  const response = await fetch(`/api/media/folders?id=${folder.id}`, {
                    method: "DELETE",
                  });
                  const data = await response.json();
                  if (!response.ok) return setMessage(data.error ?? "Folder gagal dihapus.");
                  setFolders((current) => current.filter((entry) => entry.id !== folder.id));
                  if (folderId === folder.id) setFolderId("");
                  setMessage("Folder dihapus.");
                }}
              >
                Hapus
              </button>
            </div>
          ))}
        </div>
      </div>
      {message && (
        <p className="form-notice" role="status">
          {message}
        </p>
      )}
      <section className="media-grid" aria-label="Daftar media">
        {visibleMedia.map((item) => (
          <article className="panel media-card" key={item.id}>
            <label className="media-card-select">
              <input
                type="checkbox"
                aria-label={`Pilih ${item.originalFilename}`}
                checked={selectedIds.has(item.id)}
                onChange={(event) =>
                  setSelectedIds((current) => {
                    const next = new Set(current);
                    if (event.target.checked) next.add(item.id);
                    else next.delete(item.id);
                    return next;
                  })
                }
              />
              <span className="visually-hidden">Pilih file ini</span>
            </label>
            <div className="media-preview">
              {preview[item.id] && item.mimeType.startsWith("image/") ? (
                <button
                  className="media-preview-open"
                  type="button"
                  onClick={() => setSelected(item)}
                  aria-label={`Buka detail ${item.originalFilename}`}
                >
                  <img src={preview[item.id]} alt={item.altText ?? ""} />
                </button>
              ) : item.mimeType.startsWith("image/") ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelected(item);
                    void showPreview(item);
                  }}
                >
                  Lihat gambar
                </button>
              ) : preview[item.id] ? (
                <a href={preview[item.id]} target="_blank" rel="noreferrer">
                  Buka preview PDF
                </a>
              ) : (
                <button
                  type="button"
                  className="pdf-preview"
                  onClick={() => void showPreview(item)}
                >
                  PDF · preview
                </button>
              )}
            </div>
            <button
              className="media-card-title"
              type="button"
              onClick={() => {
                setSelected(item);
                void showPreview(item);
              }}
              title={item.originalFilename}
            >
              {item.originalFilename}
            </button>
            <small>
              {(item.size / 1024).toFixed(0)} KB · {item.mimeType} ·{" "}
              {new Date(item.createdAt).toLocaleDateString("id-ID")}
            </small>
            <div className="media-card-footer">
              <small>{item.folder?.name ?? "Tanpa folder"}</small>
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setSelected(item);
                  void showPreview(item);
                }}
              >
                Detail
              </button>
            </div>
          </article>
        ))}
        {!visibleMedia.length && (
          <div className="panel empty-state">
            <p>
              {search
                ? "Tidak ada media yang cocok dengan pencarian."
                : "Folder ini belum memiliki file."}
            </p>
          </div>
        )}
      </section>
      {selected && (
        <div className="media-drawer-backdrop" onClick={() => setSelected(null)}>
          <aside
            className="media-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="media-detail-title"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={trapDialogFocus}
          >
            <div className="media-drawer-heading">
              <div>
                <p className="eyebrow">MEDIA DETAIL</p>
                <h2 id="media-detail-title">Detail media</h2>
              </div>
              <button
                ref={closeDrawerButton}
                type="button"
                className="icon-button"
                aria-label="Tutup detail media"
                onClick={() => setSelected(null)}
              >
                ×
              </button>
            </div>
            <div className="media-drawer-preview">
              {preview[selected.id] && selected.mimeType.startsWith("image/") ? (
                <img src={preview[selected.id]} alt={selected.altText ?? ""} />
              ) : selected.mimeType.startsWith("image/") ? (
                <button type="button" onClick={() => void showPreview(selected)}>
                  Tampilkan preview
                </button>
              ) : preview[selected.id] ? (
                <a href={preview[selected.id]} target="_blank" rel="noreferrer">
                  Buka PDF
                </a>
              ) : (
                <button type="button" onClick={() => void showPreview(selected)}>
                  Preview PDF
                </button>
              )}
            </div>
            <strong className="media-drawer-filename">{selected.originalFilename}</strong>
            <dl className="media-metadata">
              <div>
                <dt>Jenis</dt>
                <dd>{selected.mimeType}</dd>
              </div>
              <div>
                <dt>Ukuran</dt>
                <dd>{(selected.size / 1024).toFixed(0)} KB</dd>
              </div>
              <div>
                <dt>Diunggah</dt>
                <dd>{new Date(selected.createdAt).toLocaleDateString("id-ID")}</dd>
              </div>
              <div>
                <dt>Pengunggah</dt>
                <dd>{selected.uploader?.name ?? "Pengguna nonaktif"}</dd>
              </div>
            </dl>
            <label>
              Alt text
              <input
                defaultValue={selected.altText ?? ""}
                maxLength={500}
                onBlur={(event) => {
                  if (event.currentTarget.value !== (selected.altText ?? ""))
                    void updateMetadata(selected, "altText", event.currentTarget.value);
                }}
              />
            </label>
            <label>
              Caption
              <input
                defaultValue={selected.caption ?? ""}
                maxLength={500}
                onBlur={(event) => {
                  if (event.currentTarget.value !== (selected.caption ?? ""))
                    void updateMetadata(selected, "caption", event.currentTarget.value);
                }}
              />
            </label>
            <label>
              Folder
              <select
                value={selected.folderId ?? ""}
                onChange={(event) => {
                  void move(selected, event.target.value);
                  setSelected({
                    ...selected,
                    folderId: event.target.value || null,
                    folder: folders.find((folder) => folder.id === event.target.value) ?? null,
                  });
                }}
              >
                <option value="">Tanpa folder</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="media-drawer-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => void copyUrl(selected)}
              >
                Salin URL
              </button>
              <button
                type="button"
                className="button button-danger"
                onClick={() => void remove(selected)}
              >
                Hapus media
              </button>
            </div>
          </aside>
        </div>
      )}
      {uploadOpen && (
        <div className="media-drawer-backdrop" onClick={() => setUploadOpen(false)}>
          <section
            className="media-upload-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="media-upload-title"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={trapDialogFocus}
          >
            <div className="media-drawer-heading">
              <div>
                <p className="eyebrow">ASSET LIBRARY</p>
                <h2 id="media-upload-title">Upload media</h2>
              </div>
              <button
                ref={closeUploadButton}
                type="button"
                className="icon-button"
                aria-label="Tutup upload"
                onClick={() => setUploadOpen(false)}
              >
                ×
              </button>
            </div>
            <form className="media-upload" onSubmit={upload}>
              <label>
                File gambar atau PDF
                <input
                  name="file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  required
                />
              </label>
              <label>
                Alt text
                <input name="altText" maxLength={500} placeholder="Deskripsi singkat gambar" />
              </label>
              <label>
                Caption
                <input
                  name="caption"
                  maxLength={500}
                  placeholder="Keterangan yang tampil bersama gambar"
                />
              </label>
              <label>
                Folder
                <select value={folderId} onChange={(event) => setFolderId(event.target.value)}>
                  <option value="">Tanpa folder</option>
                  {folders.map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {folder.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>
                  <input name="private" type="checkbox" value="true" /> File privat (hanya dapat
                  dipreview pengguna CMS)
                </span>
              </label>
              <p className="media-upload-help">
                JPEG, PNG, WebP. PDF disimpan private. Batas file 4 MB.
              </p>
              <button className="button button-primary" disabled={pending}>
                {pending ? "Mengunggah…" : "Unggah file"}
              </button>
              {pending && (
                <div
                  className="media-upload-progress"
                  role="progressbar"
                  aria-label="Proses upload"
                  aria-valuemin={uploadProgress === null ? undefined : 0}
                  aria-valuemax={uploadProgress === null ? undefined : 100}
                  aria-valuenow={uploadProgress ?? undefined}
                  aria-valuetext={
                    uploadProgress === null
                      ? "Upload sedang berlangsung"
                      : `Upload ${uploadProgress}%`
                  }
                >
                  <span
                    className={uploadProgress === null ? "indeterminate" : ""}
                    style={uploadProgress === null ? undefined : { width: `${uploadProgress}%` }}
                  />
                </div>
              )}
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
