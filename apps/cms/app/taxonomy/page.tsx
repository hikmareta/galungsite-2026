import { redirect } from "next/navigation";
import { getSessionUser, hasPermission } from "@galung/auth";
import { db } from "@galung/database";
import { CmsShell } from "../components/cms-shell";
import { TaxonomyPanel } from "./taxonomy-panel";
export const dynamic = "force-dynamic";
export default async function TaxonomyPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "content.read")) redirect("/dashboard");
  const [categories, tags] = await Promise.all([
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.tag.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <CmsShell user={user} title="Taxonomy" breadcrumb="Taxonomy">
      <p className="eyebrow">CONTENT STRUCTURE</p>
      <h1>Kategori & tag</h1>
      <p className="muted">Kelola pengelompokan artikel Galung.</p>
      <TaxonomyPanel
        initialCategories={categories}
        initialTags={tags}
        canCreate={hasPermission(user, "content.create")}
        canUpdate={hasPermission(user, "content.update")}
        canDelete={hasPermission(user, "content.delete")}
      />
    </CmsShell>
  );
}
