import { redirect } from "next/navigation";
import { getSessionUser, hasPermission } from "@galung/auth";
import { db } from "@galung/database";
import { CmsShell } from "../components/cms-shell";
export const dynamic = "force-dynamic";
export default async function NavigationPage() { const user = await getSessionUser(); if (!user) redirect("/login"); if (!hasPermission(user, "navigation.manage")) redirect("/dashboard"); const menus = await db.menu.findMany({ include: { items: { orderBy: { sortOrder: "asc" } } } }); return <CmsShell user={user} title="Navigation" breadcrumb="Navigation"><p className="eyebrow">SITE STRUCTURE</p><h1>Navigation</h1><p className="muted">Menu dan submenu yang digunakan website publik.</p><section className="panel" style={{ marginTop: 32 }}>{menus.length ? menus.map((menu) => <div className="list-row" key={menu.id}><div><strong>{menu.name}</strong><small>{menu.key} · {menu.items.length} item</small></div></div>) : <div className="empty-state"><p>Belum ada menu.</p></div>}</section></CmsShell>; }
