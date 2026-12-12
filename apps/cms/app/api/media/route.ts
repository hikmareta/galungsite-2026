import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSupabaseAdmin, privateMediaBucket, publicMediaBucket } from "@galung/database/supabase";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";

const MAX_BYTES = 5 * 1024 * 1024;
const MIME_EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/svg+xml": "svg", "application/pdf": "pdf" };

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "media.manage")) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const bucket = new URL(request.url).searchParams.get("bucket") ?? publicMediaBucket;
  const media = await db.media.findMany({ where: { bucket, deletedAt: null }, orderBy: { createdAt: "desc" }, include: { uploader: { select: { name: true } } } });
  return NextResponse.json({ media });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "media.manage")) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const supabaseAdmin = getSupabaseAdmin();
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "File wajib diunggah." }, { status: 400 });
  if (file.size === 0 || file.size > MAX_BYTES) return NextResponse.json({ error: "Ukuran file harus antara 1 byte dan 5 MB." }, { status: 400 });
  const extension = MIME_EXTENSIONS[file.type];
  if (!extension) return NextResponse.json({ error: "Tipe file tidak diizinkan." }, { status: 415 });
  const bucket = form.get("private") === "true" ? privateMediaBucket : publicMediaBucket;
  const bytes = Buffer.from(await file.arrayBuffer());
  const checksum = createHash("sha256").update(bytes).digest("hex");
  const storageKey = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${extension}`;
  const upload = await supabaseAdmin.storage.from(bucket).upload(storageKey, bytes, { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (upload.error) return NextResponse.json({ error: "Upload media gagal." }, { status: 502 });
  const url = bucket === publicMediaBucket ? supabaseAdmin.storage.from(bucket).getPublicUrl(storageKey).data.publicUrl : null;
  try {
    const media = await db.media.create({ data: { bucket, storageKey, filename: storageKey.split("/").pop()!, originalFilename: file.name.slice(0, 255), url, mimeType: file.type, size: file.size, checksum, altText: typeof form.get("altText") === "string" ? String(form.get("altText")).slice(0, 500) : null, uploadedBy: user.id } });
    await writeAuditLog({ action: "CREATE", entityType: "Media", entityId: media.id, userId: user.id, metadata: { bucket, storageKey, checksum } });
    return NextResponse.json({ media }, { status: 201 });
  } catch {
    await supabaseAdmin.storage.from(bucket).remove([storageKey]);
    return NextResponse.json({ error: "Metadata media gagal disimpan; upload dibatalkan." }, { status: 500 });
  }
}
