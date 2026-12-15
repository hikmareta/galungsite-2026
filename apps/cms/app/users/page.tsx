import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { UsersPanel } from "./users-panel";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const current = await getSessionUser();
  if (!current) redirect("/login");
  if (!hasPermission(current, "users.manage")) redirect("/dashboard");
  const [users, roles] = await Promise.all([
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      include: { roles: { include: { role: true } } },
    }),
    db.role.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return (
    <CmsShell user={current} title="Users" breadcrumb="Users">
      <div className="welcome-row">
        <div>
          <p className="eyebrow">ACCESS CONTROL</p>
          <h1>Pengguna</h1>
          <p className="muted">Kelola akses admin dan editor Galung.</p>
        </div>
      </div>
      <section className="panel" style={{ marginTop: 32 }}>
        <div className="panel-heading">
          <div>
            <h2>Semua pengguna</h2>
            <p className="muted">{users.length} akun terdaftar</p>
          </div>
        </div>
        <UsersPanel
          initialUsers={users.map(({ roles, ...user }) => ({
            ...user,
            roles: roles.map(({ role }) => ({ id: role.id, name: role.name })),
          }))}
          roleOptions={roles.filter(
            (role) => current.roles.includes("ADMIN") || role.name !== "ADMIN",
          )}
        />
      </section>
    </CmsShell>
  );
}
