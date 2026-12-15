import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { ProductPanel } from "./product-panel";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "content.read")) redirect("/dashboard");
  const [products, media] = await Promise.all([
    db.product.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        translations: true,
        featuredImage: { select: { id: true, filename: true, url: true, altText: true } },
        releases: { select: { id: true, platform: true, version: true, isPublished: true } },
      },
    }),
    db.media.findMany({
      where: {
        deletedAt: null,
        mimeType: { startsWith: "image/" },
        bucket: process.env.SUPABASE_PUBLIC_MEDIA_BUCKET ?? "public-media",
      },
      orderBy: { createdAt: "desc" },
      select: { id: true, filename: true, altText: true },
    }),
  ]);
  return (
    <CmsShell user={user} title="Product" breadcrumb="Product">
      <p className="eyebrow">PRODUCT MANAGEMENT</p>
      <h1>Products</h1>
      <p className="muted">Kelola deskripsi, fitur terverifikasi, terjemahan, dan media produk.</p>
      <ProductPanel
        initialProducts={JSON.parse(JSON.stringify(products))}
        media={media}
        canCreate={hasPermission(user, "content.create")}
        canUpdate={hasPermission(user, "content.update")}
        canDelete={hasPermission(user, "content.delete")}
        canPublish={hasPermission(user, "content.publish")}
      />
    </CmsShell>
  );
}
