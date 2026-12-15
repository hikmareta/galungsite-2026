import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
export const dynamic = "force-dynamic";
export default async function ActivityLogsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "audit.read")) redirect("/dashboard");
  const logs = await db.auditLog.findMany({
    take: 100,
    orderBy: { createdAt: "desc" },
    include: { user: true },
  });
  return (
    <CmsShell user={user} title="Activity Logs" breadcrumb="Activity Logs">
      <p className="eyebrow">AUDIT TRAIL</p>
      <h1>Aktivitas</h1>
      <p className="muted">Aktivitas administratif terbaru.</p>
      <section className="panel" style={{ marginTop: 32 }}>
        {logs.length ? (
          logs.map((log) => (
            <div className="activity-row" key={log.id}>
              <span className="avatar">{(log.user?.name ?? "S")[0]}</span>
              <div>
                <strong>
                  {log.action} · {log.entityType}
                </strong>
                <small>
                  {log.user?.name ?? "System"} · {log.createdAt.toLocaleString("id-ID")}
                </small>
              </div>
            </div>
          ))
        ) : (
          <div className="empty-state">
            <p>Belum ada aktivitas.</p>
          </div>
        )}
      </section>
    </CmsShell>
  );
}
