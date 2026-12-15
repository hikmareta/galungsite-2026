import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { MediaLibraryPanel } from "./media-panel";

export const dynamic = "force-dynamic";

export default async function MediaPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "media.manage")) redirect("/dashboard");
  const [folders, media] = await Promise.all([
    db.mediaFolder.findMany({
      orderBy: [{ parentId: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: {
            media: { where: { deletedAt: null } },
            children: true,
          },
        },
      },
    }),
    db.media.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      include: { uploader: { select: { name: true } }, folder: true },
    }),
  ]);
  return (
    <CmsShell user={user} title="Media" breadcrumb="Media">
      <p className="eyebrow">ASSET LIBRARY</p>
      <h1>Media Library</h1>
      <p className="muted">Unggah, atur folder, dan perbarui metadata aset Galung.</p>
      <MediaLibraryPanel
        initialMedia={JSON.parse(JSON.stringify(media))}
        initialFolders={JSON.parse(JSON.stringify(folders))}
      />
    </CmsShell>
  );
}
