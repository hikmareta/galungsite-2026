"use client";

import { useState } from "react";

type Submission = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "NEW" | "IN_PROGRESS" | "CLOSED";
  consent: boolean;
  createdAt: string;
  managedBy: { name: string } | null;
};

export function ContactsPanel({ initialSubmissions }: { initialSubmissions: Submission[] }) {
  const [items, setItems] = useState(initialSubmissions);
  const [filter, setFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(initialSubmissions[0]?.id ?? null);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const visible = items.filter((item) => filter === "ALL" || item.status === filter);
  const selected = items.find((item) => item.id === selectedId) ?? null;

  async function updateStatus(item: Submission, status: Submission["status"]) {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/contact", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: item.id, status }),
      });
      const data = await response.json();
      if (!response.ok) return setMessage(data.error ?? "Status pesan gagal diperbarui.");
      setItems((current) =>
        current.map((entry) => (entry.id === item.id ? { ...entry, ...data.submission } : entry)),
      );
      setMessage("Status pesan diperbarui.");
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="contact-inbox-toolbar panel">
        <label>
          Status pesan
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="ALL">Semua status</option>
            <option value="NEW">Baru</option>
            <option value="IN_PROGRESS">Diproses</option>
            <option value="CLOSED">Selesai</option>
          </select>
        </label>
        <span>{visible.length} pesan</span>
      </div>
      {message && (
        <p className="form-notice" role="status">
          {message}
        </p>
      )}
      {visible.length ? (
        <div className="contact-inbox">
          <section className="panel contact-message-list" aria-label="Daftar pesan kontak">
            {visible.map((item) => (
              <button
                type="button"
                className={`contact-message-row ${selectedId === item.id ? "contact-message-active" : ""}`}
                key={item.id}
                onClick={() => setSelectedId(item.id)}
              >
                <span className={`status-dot status-${item.status.toLowerCase()}`} />
                <span>
                  <strong>{item.name}</strong>
                  <small>{item.subject}</small>
                  <small>{new Date(item.createdAt).toLocaleString("id-ID")}</small>
                </span>
                <span className="contact-status-label">{item.status.replace("_", " ")}</span>
              </button>
            ))}
          </section>
          {selected && (
            <article className="panel contact-message-detail">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">CONTACT MESSAGE</p>
                  <h2>{selected.subject}</h2>
                </div>
                <span className={`badge status-${selected.status.toLowerCase()}`}>
                  {selected.status.replace("_", " ")}
                </span>
              </div>
              <div className="contact-sender">
                <strong>{selected.name}</strong>
                <a
                  href={`mailto:${encodeURIComponent(selected.email)}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}
                >
                  {selected.email}
                </a>
                <small>{new Date(selected.createdAt).toLocaleString("id-ID")}</small>
              </div>
              <p className="contact-message-body">{selected.message}</p>
              <small>
                Persetujuan penyimpanan data: {selected.consent ? "Diberikan" : "Tidak diberikan"}
              </small>
              <label className="contact-status-control">
                Status
                <select
                  disabled={pending}
                  value={selected.status}
                  onChange={(event) =>
                    void updateStatus(selected, event.target.value as Submission["status"])
                  }
                >
                  <option value="NEW">Baru</option>
                  <option value="IN_PROGRESS">Diproses</option>
                  <option value="CLOSED">Selesai</option>
                </select>
              </label>
              <p className="field-help">
                Balasan dibuka di email client. Pesan dan alamat email hanya tersedia bagi pengguna
                dengan izin Contact Management.
              </p>
            </article>
          )}
        </div>
      ) : (
        <div className="panel empty-state">
          <p>
            {filter === "ALL" ? "Belum ada pesan kontak." : "Tidak ada pesan dengan status ini."}
          </p>
          <small>Pesan dari formulir publik akan muncul di sini setelah diterima.</small>
        </div>
      )}
    </>
  );
}
