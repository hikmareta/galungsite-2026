"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type MenuEntry = {
  id: string;
  parentId: string | null;
  label: string;
  href: string;
  sortOrder: number;
};

export function SiteHeader({
  items,
  locale,
  alternateHref,
  downloadHref,
  currentPath,
  homeHref,
}: {
  items: MenuEntry[];
  locale: "id" | "en";
  alternateHref: string | null;
  downloadHref: string | null;
  currentPath: string;
  homeHref: string;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);
  const isCurrent = (href: string) => {
    try {
      const target = new URL(href, "https://galung.id");
      const path = target.pathname.replace(/\/+$/, "") || "/";
      const current = currentPath.replace(/\/+$/, "") || "/";
      if (target.hash && path === current) return false;
      return path === current || (path !== "/" && current.startsWith(`${path}/`));
    } catch {
      return false;
    }
  };
  function renderItems(entries: MenuEntry[], parentId: string | null = null): React.ReactNode {
    const children = entries
      .filter((item) => item.parentId === parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    if (
      parentId === null &&
      !children.some((item) => item.href.replace(/\/+$/, "") === "/pencipta-galung")
    ) {
      children.push({
        id: "creator-profile",
        parentId: null,
        label: "Pencipta Galung",
        href: "/pencipta-galung",
        sortOrder: Number.MAX_SAFE_INTEGER,
      });
    }
    if (!children.length) return null;
    return (
      <ul>
        {children.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              aria-current={isCurrent(item.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
            {renderItems(entries, item.id)}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <header className="site-header">
      <Link className="site-brand" href={homeHref} onClick={() => setOpen(false)}>
        <span className="site-brand-mark" aria-hidden="true" />
        <span>galung</span>
      </Link>
      <button
        className="site-menu-toggle"
        type="button"
        aria-controls="public-navigation"
        aria-expanded={open}
        aria-label={open ? "Tutup navigasi" : "Buka navigasi"}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">{open ? "×" : "☰"}</span>
      </button>
      <nav
        id="public-navigation"
        className={open ? "site-nav-open" : ""}
        aria-label={locale === "id" ? "Navigasi utama" : "Main navigation"}
      >
        {renderItems(items)}
      </nav>
      <div className="site-header-actions">
        <div
          className="language-links"
          aria-label={locale === "id" ? "Pilih bahasa" : "Choose language"}
        >
          {locale === "id" ? (
            <span aria-current="page">ID</span>
          ) : alternateHref ? (
            <Link href={alternateHref}>ID</Link>
          ) : (
            <span aria-label="Bahasa Indonesia belum tersedia">ID</span>
          )}
          {locale === "en" ? (
            <span aria-current="page">EN</span>
          ) : alternateHref ? (
            <Link href={alternateHref}>EN</Link>
          ) : (
            <span aria-label="English translation unavailable">EN</span>
          )}
        </div>
        {downloadHref && (
          <Link className="site-download" href={downloadHref}>
            Download
          </Link>
        )}
      </div>
    </header>
  );
}
