import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { RolesPanel } from "./roles-panel";
export const dynamic = "force-dynamic";
export default async function RolesPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "roles.manage")) redirect("/dashboard");
  const [roles, permissions] = await Promise.all([
    db.role.findMany({
      include: { permissions: { include: { permission: true } } },
      orderBy: { name: "asc" },
    }),
    db.permission.findMany({ orderBy: { key: "asc" } }),
  ]);
  return (
    <CmsShell user={user} title="Roles" breadcrumb="Users">
      <p className="eyebrow">ACCESS CONTROL</p>
      <h1>Roles & permission</h1>
      <p className="muted">Konfigurasi akses setiap role.</p>
      <RolesPanel roles={roles} permissions={permissions} />
    </CmsShell>
  );
}
