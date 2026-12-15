import { NextResponse } from "next/server";
import { Prisma } from "@galung/database";
import { db } from "@galung/database";
import { getSupabaseAdmin, publicMediaBucket } from "@galung/database/supabase";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { revalidatePublicWebsite } from "../../../lib/revalidate-web";
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  const { id } = await context.params;
  if (!user || !hasPermission(user, "media.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const media = await db.media.findUnique({ where: { id } });
  if (!media || media.deletedAt)
    return NextResponse.json({ error: "Media tidak ditemukan." }, { status: 404 });
  const reference = await db.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT "id"
    FROM "Post"
    WHERE "featuredImageId" = ${id}
    UNION ALL
    SELECT "id"
    FROM "PostTranslation"
    WHERE position(${media.storageKey} in "body"::text) > 0
       OR (${media.url}::text IS NOT NULL AND position(${media.url} in "body"::text) > 0)
    UNION ALL
    SELECT "pageId" AS "id"
    FROM "PageTranslation"
    WHERE position(${media.storageKey} in "sections"::text) > 0
       OR (${media.url}::text IS NOT NULL AND position(${media.url} in "sections"::text) > 0)
    UNION ALL
    SELECT "id"
    FROM "Product"
    WHERE "featuredImageId" = ${id}
    UNION ALL
    SELECT "id"
    FROM "PortfolioProject"
    WHERE "coverImageId" = ${id}
    UNION ALL
    SELECT "projectId" AS "id"
    FROM "PortfolioImage"
    WHERE "mediaId" = ${id}
    LIMIT 1
  `);
  if (reference.length)
    return NextResponse.json(
      { error: "Media masih digunakan oleh konten website." },
      { status: 409 },
    );
  let supabaseAdmin: ReturnType<typeof getSupabaseAdmin>;
  try {
    supabaseAdmin = getSupabaseAdmin();
  } catch {
    return NextResponse.json(
      { error: "Object storage belum dikonfigurasi pada server." },
      { status: 503 },
    );
  }
  const softDeletedAt = new Date();
  const softDeleted = await db.media.updateMany({
    where: { id, deletedAt: null },
    data: { deletedAt: softDeletedAt },
  });
  if (!softDeleted.count)
    return NextResponse.json({ error: "Media tidak ditemukan." }, { status: 404 });
  const removed = await supabaseAdmin.storage.from(media.bucket).remove([media.storageKey]);
  if (removed.error) {
    await db.media.updateMany({
      where: { id, deletedAt: softDeletedAt },
      data: { deletedAt: null },
    });
    return NextResponse.json({ error: "Object Storage gagal dihapus." }, { status: 502 });
  }
  await writeAuditLog({
    action: "DELETE",
    entityType: "Media",
    entityId: id,
    userId: user.id,
    metadata: { bucket: media.bucket, storageKey: media.storageKey },
  });
  const revalidation = await revalidatePublicWebsite({
    reason: "media-deleted",
    entityType: "Media",
    entityId: id,
  });
  return NextResponse.json({ ok: true, revalidation });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  const { id } = await context.params;
  if (!user || !hasPermission(user, "media.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !["altText", "caption", "folderId"].includes(key))
  )
    return NextResponse.json({ error: "Metadata media tidak valid." }, { status: 400 });
  if (body.altText !== undefined && body.altText !== null && typeof body.altText !== "string")
    return NextResponse.json({ error: "Alt text tidak valid." }, { status: 400 });
  if (body.caption !== undefined && body.caption !== null && typeof body.caption !== "string")
    return NextResponse.json({ error: "Caption tidak valid." }, { status: 400 });
  if (
    body.folderId !== undefined &&
    body.folderId !== null &&
    (typeof body.folderId !== "string" ||
      !(await db.mediaFolder.findUnique({ where: { id: body.folderId }, select: { id: true } })))
  )
    return NextResponse.json({ error: "Folder media tidak ditemukan." }, { status: 400 });
  const media = await db.media
    .update({
      where: { id },
      data: {
        ...(body.altText !== undefined
          ? {
              altText:
                typeof body.altText === "string" ? body.altText.trim().slice(0, 500) || null : null,
            }
          : {}),
        ...(body.caption !== undefined
          ? {
              caption:
                typeof body.caption === "string" ? body.caption.trim().slice(0, 500) || null : null,
            }
          : {}),
        ...(body.folderId !== undefined ? { folderId: body.folderId } : {}),
      },
    })
    .catch(() => null);
  if (!media || media.deletedAt)
    return NextResponse.json({ error: "Media tidak ditemukan." }, { status: 404 });
  await writeAuditLog({ action: "UPDATE", entityType: "Media", entityId: id, userId: user.id });
  const revalidation = await revalidatePublicWebsite({
    reason: "media-updated",
    entityType: "Media",
    entityId: id,
  });
  return NextResponse.json({ media, revalidation });
}
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  const { id } = await context.params;
  if (!user || !hasPermission(user, "media.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  let supabaseAdmin: ReturnType<typeof getSupabaseAdmin>;
  try {
    supabaseAdmin = getSupabaseAdmin();
  } catch {
    return NextResponse.json(
      { error: "Object storage belum dikonfigurasi pada server." },
      { status: 503 },
    );
  }
  const media = await db.media.findUnique({ where: { id } });
  if (!media || media.deletedAt)
    return NextResponse.json({ error: "Media tidak ditemukan." }, { status: 404 });
  if (media.bucket === publicMediaBucket) return NextResponse.json({ url: media.url });
  const signed = await supabaseAdmin.storage
    .from(media.bucket)
    .createSignedUrl(media.storageKey, 600);
  if (signed.error)
    return NextResponse.json({ error: "Signed URL gagal dibuat." }, { status: 502 });
  return NextResponse.json({ url: signed.data.signedUrl });
}
