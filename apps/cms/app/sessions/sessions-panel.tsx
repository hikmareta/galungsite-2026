"use client";
import { useEffect, useState } from "react";
type Session = { id: string; createdAt: string; expiresAt: string };
export function SessionsPanel() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [message, setMessage] = useState("Memuat session...");
  const [pending, setPending] = useState(false);
  useEffect(() => {
    fetch("/api/auth/sessions")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Session tidak dapat dimuat.");
        return data;
      })
      .then((data) => {
        setSessions(data.sessions ?? []);
        setMessage("");
      })
      .catch(() => setMessage("Session tidak dapat dimuat. Coba muat ulang halaman."));
  }, []);
  async function revoke() {
    if (!window.confirm("Akhiri semua session lain?")) return;
    setPending(true);
    try {
      const response = await fetch("/api/auth/sessions", { method: "DELETE" });
      const data = await response.json();
      setMessage(
        response.ok
          ? "Session lain berhasil diakhiri."
          : (data.error ?? "Gagal mengakhiri session."),
      );
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="panel session-panel">
      <div className="panel-heading">
        <div>
          <h2>Perangkat terhubung</h2>
          <p className="muted">{sessions.length} session aktif</p>
        </div>
        <button className="button button-primary" disabled={pending} onClick={revoke}>
          {pending ? "Memproses..." : "Akhiri session lain"}
        </button>
      </div>
      {message ? (
        <p className="form-notice" role="status">
          {message}
        </p>
      ) : sessions.length ? (
        sessions.map((session) => (
          <div className="list-row" key={session.id}>
            <span className="avatar">S</span>
            <div>
              <strong>Session aktif</strong>
              <small>
                Dibuat {new Date(session.createdAt).toLocaleString("id-ID")} · Berakhir{" "}
                {new Date(session.expiresAt).toLocaleString("id-ID")}
              </small>
            </div>
          </div>
        ))
      ) : (
        <div className="empty-state">
          <p>Tidak ada session aktif.</p>
        </div>
      )}
    </section>
  );
}
