"use client";

import { useState } from "react";

type RedirectRecord = {
  id: string;
  source: string;
  destination: string;
  statusCode: number;
  isActive: boolean;
};

export function RedirectsPanel({ initialRedirects }: { initialRedirects: RedirectRecord[] }) {
  const [redirects, setRedirects] = useState(initialRedirects);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/redirects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          source: form.get("source"),
          destination: form.get("destination"),
          statusCode: Number(form.get("statusCode")),
        }),
      });
      const data = await response.json();
      if (!response.ok) return setMessage(data.error ?? "Redirect gagal dibuat.");
      setRedirects((current) =>
        [...current, data.redirect].sort((a, b) => a.source.localeCompare(b.source)),
      );
      event.currentTarget.reset();
      setMessage("Redirect tersimpan.");
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function toggle(item: RedirectRecord) {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/redirects", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: item.id, isActive: !item.isActive }),
      });
      const data = await response.json();
      if (!response.ok) return setMessage(data.error ?? "Status redirect gagal diubah.");
      setRedirects((current) =>
        current.map((entry) => (entry.id === item.id ? data.redirect : entry)),
      );
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function remove(item: RedirectRecord) {
    if (!window.confirm(`Hapus redirect ${item.source}?`)) return;
    setPending(true);
    try {
      const response = await fetch(`/api/redirects?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) return setMessage(data.error ?? "Redirect gagal dihapus.");
      setRedirects((current) => current.filter((entry) => entry.id !== item.id));
      setMessage("Redirect dihapus.");
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <section className="panel">
        <form className="page-create-form" onSubmit={create}>
          <label>
            Source
            <input name="source" placeholder="/url-lama" required />
          </label>
          <label>
            Destination
            <input name="destination" placeholder="/url-baru atau https://..." required />
          </label>
          <label>
            Status
            <select name="statusCode" defaultValue="301">
              <option value="301">301 Permanent</option>
              <option value="302">302 Temporary</option>
              <option value="307">307 Temporary</option>
              <option value="308">308 Permanent</option>
            </select>
          </label>
          <button className="button button-primary" disabled={pending}>
            Tambah redirect
          </button>
        </form>
        {message && (
          <p className="form-notice" role="status">
            {message}
          </p>
        )}
      </section>
      <section className="panel">
        <h2>Redirect aktif dan nonaktif</h2>
        {redirects.length ? (
          redirects.map((item) => (
            <div className="list-row" key={item.id}>
              <div>
                <strong>{item.source}</strong>
                <small>
                  {item.statusCode} → {item.destination}
                </small>
              </div>
              <span className="badge">{item.isActive ? "Active" : "Disabled"}</span>
              <button className="text-button" disabled={pending} onClick={() => void toggle(item)}>
                {item.isActive ? "Nonaktifkan" : "Aktifkan"}
              </button>
              <button
                className="text-button danger"
                disabled={pending}
                onClick={() => void remove(item)}
              >
                Hapus
              </button>
            </div>
          ))
        ) : (
          <div className="empty-state">
            <p>Belum ada redirect.</p>
          </div>
        )}
      </section>
    </>
  );
}
