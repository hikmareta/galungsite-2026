import { redirect } from "next/navigation";
import { getSessionUser, hasPermission } from "@galung/auth";
import { db } from "@galung/database";
import { CmsShell } from "../components/cms-shell";
import { SettingsPanel } from "./settings-panel";
export const dynamic = "force-dynamic";
export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "settings.manage")) redirect("/dashboard");
  const settings = await db.siteSetting.findMany({ orderBy: { key: "asc" } });
  return (
    <CmsShell user={user} title="Site Settings" breadcrumb="Settings">
      <p className="eyebrow">CONFIGURATION</p>
      <h1>Pengaturan situs</h1>
      <p className="muted">Kelola identitas dan konfigurasi dasar Galung.</p>
      <SettingsPanel initialSettings={settings} />
    </CmsShell>
  );
}
