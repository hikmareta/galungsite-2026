"use client";

import { useState } from "react";

type Item = { id: string; name: string; slug: string; description?: string | null };
export function TaxonomyPanel({
  initialCategories,
  initialTags,
  canCreate,
  canUpdate,
  canDelete,
}: {
  initialCategories: Item[];
  initialTags: Item[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}) {
  const [kind, setKind] = useState<"categories" | "tags">("categories");
  const [items, setItems] = useState(initialCategories);
  const [editing, setEditing] = useState<Item | null>(null);
  const [message, setMessage] = useState("");
  function change(next: "categories" | "tags") {
    setKind(next);
    setItems(next === "categories" ? initialCategories : initialTags);
    setEditing(null);
    setMessage("");
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = {
      id: editing?.id,
      name: form.get("name"),
      slug: form.get("slug"),
      description: form.get("description"),
    };
    const response = await fetch(`/api/taxonomy/${kind}`, {
      method: editing ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error ?? "Gagal menyimpan.");
    formElement.reset();
    setItems(
      editing
        ? items.map((item) => (item.id === data.item.id ? data.item : item))
        : [...items, data.item],
    );
    setEditing(null);
    setMessage("Berhasil disimpan.");
  }
  async function remove(item: Item) {
    if (!window.confirm(`Hapus ${kind === "categories" ? "kategori" : "tag"} “${item.name}”?`))
      return;
    const response = await fetch(`/api/taxonomy/${kind}?id=${encodeURIComponent(item.id)}`, {
      method: "DELETE",
    });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error ?? "Gagal menghapus.");
    setItems(items.filter((entry) => entry.id !== item.id));
    setMessage("Berhasil dihapus.");
  }
  return (
    <section className="panel taxonomy-panel">
      <div className="tabs">
        <button
          className={kind === "categories" ? "tab-active" : ""}
          onClick={() => change("categories")}
        >
          Kategori
        </button>
        <button className={kind === "tags" ? "tab-active" : ""} onClick={() => change("tags")}>
          Tag
        </button>
      </div>
      {(canCreate || editing) && (
        <form key={editing?.id ?? kind} className="taxonomy-form" onSubmit={submit}>
          <input name="name" placeholder="Nama" defaultValue={editing?.name} required />
          <input
            name="slug"
            placeholder="slug"
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            defaultValue={editing?.slug}
            required
          />
          {kind === "categories" && (
            <input
              name="description"
              placeholder="Deskripsi (opsional)"
              defaultValue={editing?.description ?? ""}
            />
          )}
          <button className="button button-primary">{editing ? "Simpan" : "Tambah"}</button>
          {editing && (
            <button type="button" className="button" onClick={() => setEditing(null)}>
              Batal
            </button>
          )}
        </form>
      )}
      {message && (
        <p className="form-notice" role="status">
          {message}
        </p>
      )}
      <div>
        {items.length ? (
          items.map((item) => (
            <div className="list-row" key={item.id}>
              <div>
                <strong>{item.name}</strong>
                <small>
                  /{item.slug}
                  {item.description ? ` · ${item.description}` : ""}
                </small>
              </div>
              {canUpdate && (
                <button className="text-button" onClick={() => setEditing(item)}>
                  Edit
                </button>
              )}
              {canDelete && (
                <button className="text-button danger" onClick={() => void remove(item)}>
                  Hapus
                </button>
              )}
            </div>
          ))
        ) : (
          <div className="empty-state">
            <p>Belum ada {kind === "categories" ? "kategori" : "tag"}.</p>
          </div>
        )}
      </div>
    </section>
  );
}
