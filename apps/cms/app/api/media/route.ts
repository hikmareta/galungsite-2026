import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSupabaseAdmin, privateMediaBucket, publicMediaBucket } from "@galung/database/supabase";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { revalidatePublicWebsite } from "../../lib/revalidate-web";
import {
  hasEicarSignature,
  isValidMediaFile,
  MAX_MEDIA_BYTES,
  MIME_EXTENSIONS,
  safeOriginalFilename,
} from "../../../lib/media-validation";
import { scanWithClamAV } from "../../../lib/clamav";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "media.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const bucket = new URL(request.url).searchParams.get("bucket") ?? publicMediaBucket;
  const folderId = new URL(request.url).searchParams.get("folderId");
  const media = await db.media.findMany({
    where: { bucket, folderId: folderId || null, deletedAt: null },
    orderBy: { createdAt: "desc" },
    include: { uploader: { select: { name: true } }, folder: true },
  });
  return NextResponse.json({ media });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "media.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  if (Number(request.headers.get("content-length") ?? 0) > MAX_MEDIA_BYTES + 128 * 1024)
    return NextResponse.json({ error: "Ukuran request terlalu besar." }, { status: 413 });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Form upload tidak valid." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File))
    return NextResponse.json({ error: "File wajib diunggah." }, { status: 400 });
  if (file.size === 0)
    return NextResponse.json({ error: "File kosong tidak dapat diunggah." }, { status: 400 });
  if (file.size > MAX_MEDIA_BYTES)
    return NextResponse.json({ error: "Ukuran file melebihi batas 4 MB." }, { status: 413 });
  const allowedExtensions = MIME_EXTENSIONS[file.type];
  if (!allowedExtensions)
    return NextResponse.json({ error: "Tipe file tidak diizinkan." }, { status: 415 });
  const originalName = safeOriginalFilename(file.name);
  if (!originalName) return NextResponse.json({ error: "Nama file tidak valid." }, { status: 400 });
  const claimedExtension = originalName.split(".").pop()?.toLowerCase();
  if (!claimedExtension || !allowedExtensions.includes(claimedExtension))
    return NextResponse.json(
      { error: "Ekstensi file tidak cocok dengan tipe MIME." },
      { status: 400 },
    );
  const bytes = Buffer.from(await file.arrayBuffer());
  const scannerConfigured = Boolean(process.env.CLAMAV_HOST);
  const hasEicar = hasEicarSignature(bytes);
  if (hasEicar && !scannerConfigured)
    return NextResponse.json({ error: "File terdeteksi sebagai malware." }, { status: 422 });
  if (!isValidMediaFile(bytes, file.type) && !(scannerConfigured && hasEicar))
    return NextResponse.json(
      {
        error:
          file.type === "application/pdf"
            ? "PDF tidak valid atau mengandung konten aktif yang ditolak."
            : "Isi file tidak cocok dengan tipe MIME.",
      },
      { status: 415 },
    );
  if (scannerConfigured) {
    const scan = await scanWithClamAV(bytes);
    if (scan.status === "unavailable")
      return NextResponse.json(
        { error: "Upload dinonaktifkan: layanan pemindai malware tidak tersedia." },
        { status: 503 },
      );
    if (scan.status === "infected")
      return NextResponse.json(
        { error: "File ditolak karena terdeteksi sebagai malware." },
        { status: 422 },
      );
  }
  const folderId =
    typeof form.get("folderId") === "string" && String(form.get("folderId"))
      ? String(form.get("folderId"))
      : null;
  if (
    folderId &&
    !(await db.mediaFolder.findUnique({ where: { id: folderId }, select: { id: true } }))
  )
    return NextResponse.json({ error: "Folder media tidak ditemukan." }, { status: 400 });
  const isPrivate = form.get("private") === "true" || file.type === "application/pdf";
  if (isPrivate && privateMediaBucket === publicMediaBucket)
    return NextResponse.json(
      { error: "Bucket public dan private harus dikonfigurasi terpisah." },
      { status: 503 },
    );
  const bucket = isPrivate ? privateMediaBucket : publicMediaBucket;
  const extension = allowedExtensions[0];
  let supabaseAdmin: ReturnType<typeof getSupabaseAdmin>;
  try {
    supabaseAdmin = getSupabaseAdmin();
  } catch {
    return NextResponse.json(
      { error: "Object storage belum dikonfigurasi pada server." },
      { status: 503 },
    );
  }
  const checksum = createHash("sha256").update(bytes).digest("hex");
  const storageKey = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${extension}`;
  const upload = await supabaseAdmin.storage.from(bucket).upload(storageKey, bytes, {
    contentType: file.type === "application/pdf" ? "application/octet-stream" : file.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (upload.error) return NextResponse.json({ error: "Upload media gagal." }, { status: 502 });
  const url =
    bucket === publicMediaBucket
      ? supabaseAdmin.storage.from(bucket).getPublicUrl(storageKey).data.publicUrl
      : null;
  let mediaId: string | undefined;
  try {
    const media = await db.media.create({
      data: {
        bucket,
        storageKey,
        filename: storageKey.split("/").pop()!,
        originalFilename: originalName.slice(0, 255),
        url,
        mimeType: file.type,
        size: file.size,
        checksum,
        altText:
          typeof form.get("altText") === "string"
            ? String(form.get("altText")).slice(0, 500)
            : null,
        caption:
          typeof form.get("caption") === "string"
            ? String(form.get("caption")).slice(0, 500)
            : null,
        folderId,
        uploadedBy: user.id,
      },
    });
    mediaId = media.id;
    await writeAuditLog({
      action: "CREATE",
      entityType: "Media",
      entityId: media.id,
      userId: user.id,
      metadata: { bucket, storageKey, checksum },
    });
    const revalidation = await revalidatePublicWebsite({
      reason: "media-created",
      entityType: "Media",
      entityId: media.id,
    });
    return NextResponse.json({ media, revalidation }, { status: 201 });
  } catch {
    if (mediaId) await db.media.deleteMany({ where: { id: mediaId } });
    await supabaseAdmin.storage.from(bucket).remove([storageKey]);
    return NextResponse.json(
      { error: "Metadata media gagal disimpan; upload dibatalkan." },
      { status: 500 },
    );
  }
}
