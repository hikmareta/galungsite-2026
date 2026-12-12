import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSupabaseAdmin, publicMediaBucket } from "@galung/database/supabase";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser(); const { id } = await context.params;
  if (!user || !hasPermission(user, "media.manage")) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const supabaseAdmin = getSupabaseAdmin(); const media = await db.media.findUnique({ where: { id } }); if (!media || media.deletedAt) return NextResponse.json({ error: "Media tidak ditemukan." }, { status: 404 });
  const removed = await supabaseAdmin.storage.from(media.bucket).remove([media.storageKey]); if (removed.error) return NextResponse.json({ error: "Object Storage gagal dihapus." }, { status: 502 });
  await db.media.update({ where: { id }, data: { deletedAt: new Date() } });
  await writeAuditLog({ action: "DELETE", entityType: "Media", entityId: id, userId: user.id, metadata: { bucket: media.bucket, storageKey: media.storageKey } });
  return NextResponse.json({ ok: true });
}
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser(); const { id } = await context.params;
  if (!user || !hasPermission(user, "media.manage")) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const supabaseAdmin = getSupabaseAdmin(); const media = await db.media.findUnique({ where: { id } }); if (!media || media.deletedAt) return NextResponse.json({ error: "Media tidak ditemukan." }, { status: 404 });
  if (media.bucket === publicMediaBucket) return NextResponse.json({ url: media.url });
  const signed = await supabaseAdmin.storage.from(media.bucket).createSignedUrl(media.storageKey, 600);
  if (signed.error) return NextResponse.json({ error: "Signed URL gagal dibuat." }, { status: 502 });
  return NextResponse.json({ url: signed.data.signedUrl });
}

