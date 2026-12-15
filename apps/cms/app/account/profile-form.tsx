"use client";
import { useState } from "react";
import type { SessionUser } from "@galung/auth";
export function AccountForm({ user }: { user: SessionUser }) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/account", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        currentPassword: form.get("currentPassword") || undefined,
        newPassword: form.get("newPassword") || undefined,
      }),
    });
    const data = await response.json();
    setMessage(response.ok ? "Profil berhasil diperbarui." : (data.error ?? "Gagal menyimpan."));
    setPending(false);
    if (response.ok) event.currentTarget.reset();
  }
  return (
    <section className="panel" style={{ marginTop: 32 }}>
      <p>
        Email: <strong>{user.email}</strong>
      </p>
      <p>
        Role: <strong>{user.roles.join(", ")}</strong>
      </p>
      <form className="user-form" onSubmit={submit}>
        <label>
          Nama
          <input name="name" defaultValue={user.name} minLength={2} maxLength={120} required />
        </label>
        <label>
          Password saat ini
          <input
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            placeholder="Hanya diperlukan untuk mengganti password"
          />
        </label>
        <label>
          Password baru
          <input
            name="newPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Kosongkan jika tidak mengganti"
            minLength={12}
            maxLength={256}
          />
        </label>
        <button className="button button-primary" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan perubahan"}
        </button>
      </form>
      {message && (
        <p role="status" className="form-notice">
          {message}
        </p>
      )}
    </section>
  );
}
