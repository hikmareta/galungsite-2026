"use client";
import Link from "next/link";
import { useState } from "react";
import type { SessionUser } from "@galung/auth";
import { Icon, type IconName } from "@galung/ui";
const nav: [string, string, IconName, string][] = [
  ["Dashboard", "/dashboard", "dashboard", "content.read"],
  ["Pages", "/pages", "pages", "content.read"],
  ["News & Articles", "/articles", "articles", "content.read"],
  ["Translation Manager", "/translations", "navigation", "content.read"],
  ["Redirects", "/redirects", "navigation", "redirects.manage"],
  ["Products", "/products", "portfolio", "content.read"],
  ["Portfolio", "/portfolio", "portfolio", "content.read"],
  ["Downloads", "/downloads", "downloads", "content.read"],
  ["Contact Inbox", "/contacts", "activity", "contact.manage"],
  ["Media Library", "/media", "media", "media.manage"],
  ["Taxonomy", "/taxonomy", "tags", "content.read"],
  ["Navigation", "/navigation", "navigation", "navigation.manage"],
  ["Company Identity", "/settings", "settings", "settings.manage"],
  ["Users & Roles", "/users", "users", "users.manage"],
  ["Activity Logs", "/activity-logs", "activity", "audit.read"],
  ["Panduan CMS", "/panduan", "pages", "authenticated"],
  ["Profil", "/account", "profile", "authenticated"],
];
export function CmsShell({
  children,
  user,
  title,
  breadcrumb,
}: {
  children: React.ReactNode;
  user: SessionUser;
  title: string;
  breadcrumb: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="cms-shell">
      <aside id="cms-navigation" className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <strong>galung</strong>
            <small>CONTENT STUDIO</small>
          </div>
        </div>
        <nav aria-label="Navigasi utama">
          {nav
            .filter(
              ([, , , permission]) =>
                permission === "authenticated" ||
                user.roles.includes("ADMIN") ||
                user.permissions.includes(permission),
            )
            .map(([label, href, icon]) => (
              <Link
                key={label}
                href={href}
                onClick={() => setOpen(false)}
                className={
                  breadcrumb === label ||
                  (breadcrumb === "Product" && label === "Products") ||
                  (breadcrumb === "Portfolio" && label === "Portfolio") ||
                  (breadcrumb === "Downloads" && label === "Downloads") ||
                  (breadcrumb === "Contact Inbox" && label === "Contact Inbox") ||
                  (breadcrumb === "Artikel" && label === "News & Articles") ||
                  (breadcrumb === "Media" && label === "Media Library") ||
                  (breadcrumb === "Overview" && label === "Dashboard")
                    ? "active"
                    : ""
                }
              >
                <span className="nav-icon">
                  <Icon name={icon} size={18} />
                </span>
                {label}
              </Link>
            ))}
        </nav>
        <div className="sidebar-footer">
          <span className="avatar">{user.name[0]}</span>
          <div>
            <strong>{user.name}</strong>
            <small>{user.roles.join(", ")}</small>
          </div>
          <form action="/api/auth/logout" method="post">
            <button aria-label="Keluar">Keluar</button>
          </form>
        </div>
      </aside>
      {open && (
        <button
          className="sidebar-overlay"
          aria-label="Tutup menu"
          onClick={() => setOpen(false)}
        />
      )}
      <main className="main">
        <header className="topbar">
          <button
            className="menu-button"
            aria-controls="cms-navigation"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={open ? "Tutup menu" : "Buka menu"}
          >
            Menu
          </button>
          <div className="breadcrumbs">
            <Link href="/dashboard">Galung CMS</Link>
            <b>/</b>
            <strong>{title}</strong>
          </div>
          <div className="top-actions">
            <a href="https://galung.id" target="_blank" rel="noreferrer">
              View Website ↗
            </a>
            <Link href="/account" aria-label={`Pengaturan profil ${user.name}`}>
              {user.name}
            </Link>
            <form action="/api/auth/logout" method="post">
              <button aria-label="Keluar">Keluar</button>
            </form>
          </div>
        </header>
        <div className="content">{children}</div>
      </main>
    </div>
  );
}
