import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { PortfolioPanel } from "./portfolio-panel";

export const dynamic = "force-dynamic";

export default async function PortfolioPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "content.read")) redirect("/dashboard");
  const [projects, media] = await Promise.all([
    db.portfolioProject.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        translations: true,
        coverImage: { select: { id: true, filename: true, url: true, altText: true } },
        gallery: {
          orderBy: { sortOrder: "asc" },
          include: { media: { select: { id: true, filename: true, url: true, altText: true } } },
        },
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
    <CmsShell user={user} title="Portfolio" breadcrumb="Portfolio">
      <p className="eyebrow">PROJECT MANAGEMENT</p>
      <h1>Portfolio</h1>
      <p className="muted">Kelola project, kategori, tahun, gambar cover, galeri, dan publikasi.</p>
      <PortfolioPanel
        initialProjects={JSON.parse(JSON.stringify(projects))}
        media={media}
        canCreate={hasPermission(user, "content.create")}
        canUpdate={hasPermission(user, "content.update")}
        canDelete={hasPermission(user, "content.delete")}
        canPublish={hasPermission(user, "content.publish")}
      />
    </CmsShell>
  );
}
