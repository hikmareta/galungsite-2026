"use client";

import Link from "next/link";
import { useState } from "react";
import type { SessionUser } from "@galung/auth";

const nav = [["Overview", "/", "⌂"], ["Pages", "/pages", "▤"], ["Taxonomy", "/taxonomy", "◇"], ["Navigation", "/navigation", "⌁"], ["Users", "/users", "♙"], ["Roles", "/roles", "⚿"], ["Sessions", "/sessions", "◉"], ["Settings", "/settings", "⚙"], ["Activity Logs", "/activity-logs", "◷"]];

export function CmsShell({ children, user, title, breadcrumb }: { children: React.ReactNode; user: SessionUser; title: string; breadcrumb: string }) {
  const [open, setOpen] = useState(false);
  return <div className="cms-shell">
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="brand"><span className="brand-mark">G</span><div><strong>galung</strong><small>CONTENT STUDIO</small></div></div>
      <nav aria-label="Navigasi utama">{nav.filter(([, href]) => href === "/" || user.roles.includes("ADMIN") || !["/users", "/settings"].includes(href as string)).map(([label, href, icon]) => <Link className={breadcrumb === label ? "active" : ""} href={href as string} key={label}><span>{icon}</span>{label}</Link>)}</nav>
      <div className="sidebar-footer"><span className="avatar">{user.name[0]}</span><div><strong>{user.name}</strong><small>{user.roles.join(", ")}</small></div><form action="/api/auth/logout" method="post"><button aria-label="Keluar">↗</button></form></div>
    </aside>
    <main className="main"><header className="topbar"><button className="menu-button" onClick={() => setOpen(!open)} aria-label="Buka menu">☰</button><div className="breadcrumbs"><span>Galung CMS</span><b>/</b><strong>{title}</strong></div><div className="top-actions"><button aria-label="Notifikasi">♧</button><span className="avatar avatar-gold">{user.name[0]}</span></div></header><div className="content">{children}</div></main>
  </div>;
}
