import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { RedirectsPanel } from "./redirects-panel";

export const dynamic = "force-dynamic";

export default async function RedirectsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "redirects.manage")) redirect("/dashboard");
  const redirects = await db.redirect.findMany({ orderBy: { source: "asc" } });
  return (
    <CmsShell user={user} title="Redirects" breadcrumb="Redirects">
      <p className="eyebrow">TECHNICAL SEO</p>
      <h1>Redirect management</h1>
      <p className="muted">Kelola URL lama agar perpindahan konten tidak memutus tautan publik.</p>
      <RedirectsPanel initialRedirects={redirects} />
    </CmsShell>
  );
}
