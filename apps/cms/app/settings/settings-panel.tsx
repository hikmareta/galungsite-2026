"use client";
import { useState } from "react";
type Setting = { id: string; key: string; value: unknown };
export function SettingsPanel({ initialSettings }: { initialSettings: Setting[] }) {
  const [settings, setSettings] = useState(initialSettings); const [message, setMessage] = useState("");
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); const form = new FormData(event.currentTarget); const key = String(form.get("key")); const value = String(form.get("value")); const response = await fetch("/api/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ key, value }) }); const data = await response.json(); if (!response.ok) setMessage(data.error ?? "Gagal menyimpan."); else { setMessage("Pengaturan tersimpan."); setSettings(settings.some((item) => item.key === key) ? settings.map((item) => item.key === key ? data.setting : item) : [...settings, data.setting]); event.currentTarget.reset(); } }
  return <section className="panel settings-panel"><form className="settings-form" onSubmit={save}><input name="key" placeholder="key, contoh: site.title" pattern="[a-z0-9._-]+" required /><input name="value" placeholder="Nilai pengaturan" required /><button className="button button-primary">Simpan</button></form>{message && <p className="form-notice" role="status">{message}</p>}{settings.map((setting) => <div className="list-row" key={setting.id}><div><strong>{setting.key}</strong><small>{String(setting.value)}</small></div></div>)}</section>;
}
