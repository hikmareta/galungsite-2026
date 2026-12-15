"use client";

import { useState } from "react";

type Setting = { id: string; key: string; value: unknown };
type Field = { key: string; label: string; hint: string; kind?: "url" | "email" };

const groups: { title: string; fields: Field[] }[] = [
  {
    title: "Identitas situs",
    fields: [
      {
        key: "site.title",
        label: "Nama situs",
        hint: "Nama yang digunakan pada identitas publik.",
      },
      { key: "site.tagline", label: "Tagline", hint: "Ringkasan pendek identitas Galung." },
      {
        key: "site.logoUrl",
        label: "URL logo",
        hint: "URL HTTPS atau path media publik.",
        kind: "url",
      },
      {
        key: "site.faviconUrl",
        label: "URL favicon",
        hint: "URL HTTPS atau path media publik.",
        kind: "url",
      },
    ],
  },
  {
    title: "Kontak publik",
    fields: [
      {
        key: "site.contactEmail",
        label: "Email",
        hint: "Alamat email yang ditampilkan di halaman kontak.",
        kind: "email",
      },
      {
        key: "site.contactPhone",
        label: "Telepon",
        hint: "Nomor yang dapat dihubungi pengunjung.",
      },
      {
        key: "site.contactAddress",
        label: "Alamat",
        hint: "Alamat yang telah diverifikasi untuk publikasi.",
      },
    ],
  },
  {
    title: "Tautan sosial",
    fields: [
      {
        key: "site.socialInstagram",
        label: "Instagram",
        hint: "Tautan HTTPS akun resmi.",
        kind: "url",
      },
      {
        key: "site.socialYouTube",
        label: "YouTube",
        hint: "Tautan HTTPS kanal resmi.",
        kind: "url",
      },
      {
        key: "site.socialLinkedIn",
        label: "LinkedIn",
        hint: "Tautan HTTPS profil resmi.",
        kind: "url",
      },
      {
        key: "site.socialFacebook",
        label: "Facebook",
        hint: "Tautan HTTPS halaman resmi.",
        kind: "url",
      },
    ],
  },
  {
    title: "SEO default",
    fields: [
      {
        key: "site.defaultSeoTitle",
        label: "SEO title",
        hint: "Judul fallback untuk metadata halaman.",
      },
      {
        key: "site.defaultSeoDescription",
        label: "SEO description",
        hint: "Deskripsi fallback untuk metadata halaman.",
      },
    ],
  },
];

function settingValue(value: unknown) {
  if (typeof value === "string") return value;
  return value == null ? "" : JSON.stringify(value);
}

export function SettingsPanel({ initialSettings }: { initialSettings: Setting[] }) {
  const [settings, setSettings] = useState(initialSettings);
  const [message, setMessage] = useState("");
  const [pendingKey, setPendingKey] = useState("");

  async function save(key: string, value: string) {
    setPendingKey(key);
    setMessage("");
    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ key, value }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error ?? "Pengaturan gagal disimpan.");
        return;
      }
      setSettings((current) =>
        current.some((item) => item.key === key)
          ? current.map((item) => (item.key === key ? data.setting : item))
          : [...current, data.setting],
      );
      setMessage(`${key} tersimpan.`);
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPendingKey("");
    }
  }

  return (
    <section className="settings-workspace">
      {message && (
        <p className="form-notice" role="status">
          {message}
        </p>
      )}
      {groups.map((group) => (
        <section className="panel settings-group" key={group.title}>
          <div>
            <h2>{group.title}</h2>
            <p className="muted">Nilai yang kosong tidak akan ditampilkan pada website.</p>
          </div>
          <div className="settings-fields">
            {group.fields.map((field) => {
              const value = settingValue(settings.find((item) => item.key === field.key)?.value);
              return (
                <form
                  className="settings-field"
                  key={field.key}
                  onSubmit={(event) => {
                    event.preventDefault();
                    void save(
                      field.key,
                      String(new FormData(event.currentTarget).get("value") ?? ""),
                    );
                  }}
                >
                  <label>
                    <span>{field.label}</span>
                    <input
                      name="value"
                      type={field.kind ?? "text"}
                      value={value}
                      maxLength={2000}
                      onChange={(event) => {
                        const nextValue = event.target.value;
                        setSettings((current) => {
                          const existing = current.find((item) => item.key === field.key);
                          return existing
                            ? current.map((item) =>
                                item.key === field.key ? { ...item, value: nextValue } : item,
                              )
                            : [
                                ...current,
                                { id: `draft-${field.key}`, key: field.key, value: nextValue },
                              ];
                        });
                      }}
                      aria-describedby={`${field.key}-hint`}
                    />
                    <small id={`${field.key}-hint`}>{field.hint}</small>
                  </label>
                  <button
                    className="button button-secondary"
                    type="submit"
                    disabled={pendingKey === field.key}
                  >
                    {pendingKey === field.key ? "Menyimpan…" : "Simpan"}
                  </button>
                </form>
              );
            })}
          </div>
        </section>
      ))}
      <details className="panel settings-advanced">
        <summary>Pengaturan lanjutan</summary>
        <form
          className="settings-form"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void save(String(form.get("key")), String(form.get("value")));
            event.currentTarget.reset();
          }}
        >
          <label>
            Key situs
            <input
              name="key"
              placeholder="contoh: site.integrations.example"
              pattern="[a-z0-9._-]+"
              required
              maxLength={100}
            />
          </label>
          <label>
            Nilai
            <input name="value" maxLength={2000} required />
          </label>
          <button className="button button-primary" type="submit" disabled={Boolean(pendingKey)}>
            Simpan pengaturan
          </button>
        </form>
      </details>
    </section>
  );
}
