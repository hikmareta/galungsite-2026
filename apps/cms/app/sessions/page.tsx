import { redirect } from "next/navigation";
import { getSessionUser } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { SessionsPanel } from "./sessions-panel";
export default async function SessionsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return (
    <CmsShell user={user} title="Sessions" breadcrumb="Users">
      <p className="eyebrow">SECURITY</p>
      <h1>Session aktif</h1>
      <p className="muted">Kelola perangkat yang sedang terhubung ke akun Anda.</p>
      <SessionsPanel />
    </CmsShell>
  );
}
