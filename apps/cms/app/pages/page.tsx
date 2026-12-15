import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { PagesPanel } from "./pages-panel";
export const dynamic = "force-dynamic";
export default async function PagesPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "content.read")) redirect("/dashboard");
  const pages = await db.page.findMany({
    orderBy: { updatedAt: "desc" },
    include: { translations: true },
  });
  return (
    <CmsShell user={user} title="Pages" breadcrumb="Pages">
      <p className="eyebrow">CONTENT</p>
      <h1>Pages</h1>
      <p className="muted">Buat halaman, susun section, lalu preview dan publikasikan.</p>
      <PagesPanel
        initialPages={pages}
        canCreate={hasPermission(user, "content.create")}
        canUpdate={hasPermission(user, "content.update")}
        canDelete={hasPermission(user, "content.delete")}
        canPublish={hasPermission(user, "content.publish")}
      />
    </CmsShell>
  );
}
