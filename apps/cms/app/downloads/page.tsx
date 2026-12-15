import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { DownloadPanel } from "./download-panel";

export const dynamic = "force-dynamic";

export default async function DownloadsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "content.read")) redirect("/dashboard");
  const [releases, products] = await Promise.all([
    db.downloadRelease.findMany({
      orderBy: [{ updatedAt: "desc" }],
      include: { product: { include: { translations: true } } },
    }),
    db.product.findMany({
      orderBy: { updatedAt: "desc" },
      select: { id: true, key: true, translations: { select: { locale: true, title: true } } },
    }),
  ]);
  return (
    <CmsShell user={user} title="Downloads" breadcrumb="Downloads">
      <p className="eyebrow">RELEASE MANAGEMENT</p>
      <h1>Downloads</h1>
      <p className="muted">
        Publikasikan rilis terverifikasi beserta platform, persyaratan sistem, panduan, dan FAQ.
      </p>
      {!products.length && (
        <div className="empty-state">
          <p>Buat produk sebelum menambahkan rilis download.</p>
        </div>
      )}
      <DownloadPanel
        initialReleases={JSON.parse(JSON.stringify(releases))}
        products={products}
        canCreate={hasPermission(user, "content.create")}
        canUpdate={hasPermission(user, "content.update")}
        canDelete={hasPermission(user, "content.delete")}
        canPublish={hasPermission(user, "content.publish")}
      />
    </CmsShell>
  );
}
