"use client";

import { useState } from "react";
import { publicSaveFeedback } from "../lib/revalidation-message";

type Item = {
  id: string;
  menuId: string;
  parentId: string | null;
  label: string;
  href: string;
  sortOrder: number;
  locale: "id" | "en";
};
type Menu = { id: string; key: string; name: string; items: Item[] };
type DraftItem = { clientId: string; label: string; href: string; parentClientId: string | null };
const safeHref = (href: string) =>
  (href.startsWith("/") && !href.startsWith("//")) || /^https?:\/\/\S+$/i.test(href);
function wouldCreateCycle(items: DraftItem[], itemId: string, proposedParentId: string) {
  const visited = new Set<string>();
  let currentId: string | null = proposedParentId;
  while (currentId && !visited.has(currentId)) {
    if (currentId === itemId) return true;
    visited.add(currentId);
    currentId = items.find((item) => item.clientId === currentId)?.parentClientId ?? null;
  }
  return Boolean(currentId);
}

export function NavigationPanel({ initialMenus }: { initialMenus: Menu[] }) {
  const [menus, setMenus] = useState(initialMenus);
  const [locale, setLocale] = useState<"id" | "en">("id");
  const [drafts, setDrafts] = useState<Record<string, DraftItem[]>>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  const itemsFor = (menu: Menu) =>
    drafts[menu.id] ??
    menu.items
      .filter((item) => item.locale === locale)
      .map((item) => ({
        clientId: item.id,
        label: item.label,
        href: item.href,
        parentClientId: item.parentId,
      }));
  const updateDraft = (menu: Menu, items: DraftItem[]) =>
    setDrafts((current) => ({ ...current, [menu.id]: items }));

  async function createMenu(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/navigation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ key: form.get("key"), name: form.get("name"), locale }),
      });
      const data = await response.json();
      if (!response.ok) setMessage(data.error ?? "Menu gagal dibuat.");
      else {
        setMenus((current) => [...current, data.menu]);
        event.currentTarget.reset();
        setMessage(publicSaveFeedback(data, "Menu dibuat."));
      }
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function saveMenu(event: React.FormEvent<HTMLFormElement>, menu: Menu, items: DraftItem[]) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    const invalid = items.find((item) => !item.label.trim() || !safeHref(item.href.trim()));
    if (invalid) {
      setMessage("Isi label dan gunakan tautan internal atau URL HTTP/HTTPS yang valid.");
      setPending(false);
      return;
    }
    try {
      const response = await fetch("/api/navigation", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: menu.id,
          key: form.get("key"),
          name: form.get("name"),
          locale,
          items,
        }),
      });
      const data = await response.json();
      if (!response.ok) setMessage(data.error ?? "Menu gagal disimpan.");
      else {
        setMenus((current) => current.map((item) => (item.id === menu.id ? data.menu : item)));
        setDrafts((current) => {
          const next = { ...current };
          delete next[menu.id];
          return next;
        });
        setMessage(publicSaveFeedback(data, "Menu dan urutannya tersimpan."));
      }
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function removeMenu(menu: Menu) {
    if (!window.confirm(`Hapus menu “${menu.name}” dan seluruh item-nya?`)) return;
    setPending(true);
    try {
      const response = await fetch(`/api/navigation/menus/${menu.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) setMessage(data.error ?? "Menu gagal dihapus.");
      else {
        setMenus((current) => current.filter((item) => item.id !== menu.id));
        setMessage(publicSaveFeedback(data, "Menu dihapus."));
      }
    } catch {
      setMessage("Layanan tidak tersedia. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="navigation-manager">
      <section className="panel">
        <div className="navigation-toolbar">
          <p>
            Menu dapat memiliki item bertingkat. Pilih bahasa untuk mengelola label dan tautan tiap
            versi.
          </p>
          <label>
            Bahasa
            <select
              value={locale}
              onChange={(event) => {
                setLocale(event.target.value as "id" | "en");
                setDrafts({});
              }}
            >
              <option value="id">Indonesia</option>
              <option value="en">English</option>
            </select>
          </label>
        </div>
        <form className="navigation-create-form" onSubmit={createMenu}>
          <label>
            Key
            <input name="key" placeholder="main" required />
          </label>
          <label>
            Nama menu
            <input name="name" placeholder="Menu utama" required />
          </label>
          <button className="button button-primary" disabled={pending}>
            Buat menu
          </button>
        </form>
        {message && (
          <p className="form-notice" role="status">
            {message}
          </p>
        )}
        {!menus.length && (
          <div className="empty-state">
            <p>Belum ada menu.</p>
          </div>
        )}
      </section>
      {menus.map((menu) => {
        const items = itemsFor(menu);
        return (
          <form
            className="panel navigation-menu"
            key={menu.id}
            onSubmit={(event) => saveMenu(event, menu, items)}
          >
            <div className="navigation-menu-head">
              <div>
                <p className="eyebrow">MENU · {menu.key}</p>
                <h2>{menu.name}</h2>
              </div>
              <button type="button" className="text-button danger" onClick={() => removeMenu(menu)}>
                Hapus menu
              </button>
            </div>
            <div className="navigation-menu-fields">
              <label>
                Key
                <input name="key" defaultValue={menu.key} required />
              </label>
              <label>
                Nama
                <input name="name" defaultValue={menu.name} required />
              </label>
            </div>
            <div className="navigation-item-title">
              <h3>Item · {locale.toUpperCase()}</h3>
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  updateDraft(menu, [
                    ...items,
                    { clientId: crypto.randomUUID(), label: "", href: "/", parentClientId: null },
                  ])
                }
              >
                + Tambah item
              </button>
            </div>
            {!items.length && <p className="muted">Belum ada item pada bahasa ini.</p>}
            <div className="navigation-items">
              {items.map((item, index) => (
                <div className="navigation-item-row" key={item.clientId}>
                  <span className="navigation-order">{index + 1}</span>
                  <label>
                    Label
                    <input
                      value={item.label}
                      onChange={(event) =>
                        updateDraft(
                          menu,
                          items.map((current, itemIndex) =>
                            itemIndex === index
                              ? { ...current, label: event.target.value }
                              : current,
                          ),
                        )
                      }
                      required
                    />
                  </label>
                  <label>
                    Tautan
                    <input
                      value={item.href}
                      aria-invalid={!safeHref(item.href)}
                      onChange={(event) =>
                        updateDraft(
                          menu,
                          items.map((current, itemIndex) =>
                            itemIndex === index
                              ? { ...current, href: event.target.value }
                              : current,
                          ),
                        )
                      }
                      required
                    />
                    {!safeHref(item.href) && (
                      <small className="input-error">
                        Gunakan path internal (/...) atau URL HTTP/HTTPS.
                      </small>
                    )}
                  </label>
                  <label>
                    Parent
                    <select
                      value={item.parentClientId ?? ""}
                      onChange={(event) =>
                        updateDraft(
                          menu,
                          items.map((current, itemIndex) =>
                            itemIndex === index
                              ? { ...current, parentClientId: event.target.value || null }
                              : current,
                          ),
                        )
                      }
                    >
                      <option value="">Tanpa parent</option>
                      {items
                        .filter(
                          (parent) =>
                            parent.clientId !== item.clientId &&
                            !wouldCreateCycle(items, item.clientId, parent.clientId),
                        )
                        .map((parent) => (
                          <option key={parent.clientId} value={parent.clientId}>
                            {parent.label || `Item ${items.indexOf(parent) + 1}`}
                          </option>
                        ))}
                    </select>
                  </label>
                  <div className="navigation-order-actions">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => {
                        const next = [...items];
                        [next[index - 1], next[index]] = [next[index], next[index - 1]];
                        updateDraft(menu, next);
                      }}
                      aria-label="Pindah ke atas"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={index === items.length - 1}
                      onClick={() => {
                        const next = [...items];
                        [next[index + 1], next[index]] = [next[index], next[index + 1]];
                        updateDraft(menu, next);
                      }}
                      aria-label="Pindah ke bawah"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="danger"
                      onClick={() =>
                        updateDraft(
                          menu,
                          items
                            .filter((_, itemIndex) => itemIndex !== index)
                            .map((current) =>
                              current.parentClientId === item.clientId
                                ? { ...current, parentClientId: null }
                                : current,
                            ),
                        )
                      }
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="navigation-save">
              <span className="muted">
                Internal link: /id/slug atau /en/slug · External link: HTTPS/HTTP
              </span>
              <button className="button button-primary" disabled={pending}>
                Simpan menu
              </button>
            </div>
          </form>
        );
      })}
    </div>
  );
}
