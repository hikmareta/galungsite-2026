import { redirect } from "next/navigation";
import { getSessionUser, hasPermission } from "@galung/auth";
import { db } from "@galung/database";
import { CmsShell } from "../components/cms-shell";
import { NavigationPanel } from "./navigation-panel";

export const dynamic = "force-dynamic";
export default async function NavigationPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "navigation.manage")) redirect("/dashboard");
  const menus = await db.menu.findMany({
    orderBy: { name: "asc" },
    include: { items: { orderBy: [{ locale: "asc" }, { sortOrder: "asc" }] } },
  });
  return (
    <CmsShell user={user} title="Navigation" breadcrumb="Navigation">
      <p className="eyebrow">SITE STRUCTURE</p>
      <h1>Navigation</h1>
      <p className="muted">Kelola menu utama, footer, tautan, dan submenu dalam kedua bahasa.</p>
      <NavigationPanel initialMenus={menus} />
    </CmsShell>
  );
}
