import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { revalidatePublicWebsite } from "../../lib/revalidate-web";

export const DOWNLOAD_PLATFORMS = ["windows", "macos", "linux", "android", "ios"] as const;
const include = { product: { include: { translations: true } } };
const faqValid = (value: unknown) =>
  Array.isArray(value) &&
  value.length <= 30 &&
  value.every(
    (entry) =>
      entry &&
      typeof entry === "object" &&
      typeof entry.question === "string" &&
      entry.question.trim().length > 0 &&
      entry.question.length <= 300 &&
      typeof entry.answer === "string" &&
      entry.answer.trim().length > 0 &&
      entry.answer.length <= 3000,
  );
const textListValid = (value: unknown) =>
  Array.isArray(value) &&
  value.length <= 30 &&
  value.every(
    (entry) => typeof entry === "string" && entry.trim().length > 0 && entry.length <= 1000,
  );
const validDownloadUrl = (value: unknown) => {
  if (typeof value !== "string" || value.length > 2048) return false;
  if (value.startsWith("/downloads/")) {
    try {
      const url = new URL(value, "https://galung.id");
      return url.origin === "https://galung.id" && url.pathname.startsWith("/downloads/");
    } catch {
      return false;
    }
  }
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

function validPayload(body: Record<string, unknown>) {
  return (
    typeof body.productId === "string" &&
    (body.locale === "id" || body.locale === "en") &&
    DOWNLOAD_PLATFORMS.includes(body.platform as (typeof DOWNLOAD_PLATFORMS)[number]) &&
    typeof body.version === "string" &&
    /^[0-9A-Za-z][0-9A-Za-z.+_-]{0,39}$/.test(body.version) &&
    validDownloadUrl(body.downloadUrl) &&
    (body.fileName === undefined ||
      body.fileName === null ||
      (typeof body.fileName === "string" && body.fileName.length <= 200)) &&
    (body.sizeBytes === undefined ||
      body.sizeBytes === null ||
      (typeof body.sizeBytes === "number" &&
        Number.isSafeInteger(body.sizeBytes) &&
        body.sizeBytes >= 0)) &&
    (body.checksum === undefined ||
      body.checksum === null ||
      (typeof body.checksum === "string" && body.checksum.length <= 200)) &&
    textListValid(body.systemRequirements) &&
    (body.systemRequirements as unknown[]).length > 0 &&
    textListValid(body.installationGuide) &&
    faqValid(body.faq) &&
    (body.releaseNotes === undefined ||
      body.releaseNotes === null ||
      (typeof body.releaseNotes === "string" && body.releaseNotes.length <= 10_000)) &&
    typeof body.isPublished === "boolean" &&
    (body.releasedAt === undefined ||
      body.releasedAt === null ||
      (typeof body.releasedAt === "string" && !Number.isNaN(Date.parse(body.releasedAt)))) &&
    (body.isPublished !== true ||
      body.releasedAt === undefined ||
      body.releasedAt === null ||
      Date.parse(body.releasedAt as string) <= Date.now())
  );
}

export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.read"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const [releases, products] = await Promise.all([
    db.downloadRelease.findMany({ orderBy: [{ updatedAt: "desc" }], include }),
    db.product.findMany({
      orderBy: { updatedAt: "desc" },
      select: { id: true, key: true, translations: { select: { locale: true, title: true } } },
    }),
  ]);
  return NextResponse.json({ releases, products });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.create"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const allowed = new Set([
    "productId",
    "locale",
    "platform",
    "version",
    "downloadUrl",
    "fileName",
    "sizeBytes",
    "checksum",
    "systemRequirements",
    "installationGuide",
    "faq",
    "releaseNotes",
    "isPublished",
    "releasedAt",
  ]);
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !allowed.has(key)) ||
    !validPayload(body)
  ) {
    return NextResponse.json(
      {
        error:
          "Data rilis tidak valid. Pastikan platform, versi, URL HTTPS, kebutuhan sistem, dan panduan sudah benar.",
      },
      { status: 400 },
    );
  }
  if (body.isPublished && !hasPermission(user, "content.publish"))
    return NextResponse.json({ error: "Tidak memiliki izin publikasi." }, { status: 403 });
  if (
    !(await db.product.findUnique({
      where: { id: body.productId as string },
      select: { id: true },
    }))
  )
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 400 });
  try {
    const release = await db.downloadRelease.create({
      data: {
        productId: body.productId as string,
        locale: body.locale as "id" | "en",
        platform: body.platform as string,
        version: body.version as string,
        downloadUrl: body.downloadUrl as string,
        fileName: typeof body.fileName === "string" ? body.fileName.trim() || null : null,
        sizeBytes: typeof body.sizeBytes === "number" ? body.sizeBytes : null,
        checksum: typeof body.checksum === "string" ? body.checksum.trim() || null : null,
        systemRequirements: body.systemRequirements as object,
        installationGuide: body.installationGuide as object,
        faq: body.faq as object,
        releaseNotes:
          typeof body.releaseNotes === "string" ? body.releaseNotes.trim() || null : null,
        isPublished: body.isPublished as boolean,
        releasedAt:
          typeof body.releasedAt === "string"
            ? new Date(body.releasedAt)
            : body.isPublished
              ? new Date()
              : null,
      },
      include,
    });
    await writeAuditLog({
      action: release.isPublished ? "PUBLISH" : "CREATE",
      entityType: "DownloadRelease",
      entityId: release.id,
      userId: user.id,
    });
    const revalidation = await revalidatePublicWebsite({
      reason: release.isPublished ? "download-published" : "download-created",
      entityType: "DownloadRelease",
      entityId: release.id,
    });
    return NextResponse.json({ release, revalidation }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json(
        { error: "Versi ini sudah terdaftar untuk platform tersebut." },
        { status: 409 },
      );
    throw error;
  }
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.update"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string")
    return NextResponse.json({ error: "ID rilis wajib diisi." }, { status: 400 });
  const allowed = new Set([
    "id",
    "productId",
    "locale",
    "platform",
    "version",
    "downloadUrl",
    "fileName",
    "sizeBytes",
    "checksum",
    "systemRequirements",
    "installationGuide",
    "faq",
    "releaseNotes",
    "isPublished",
    "releasedAt",
  ]);
  if (Object.keys(body).some((key) => !allowed.has(key)))
    return NextResponse.json({ error: "Payload rilis tidak valid." }, { status: 400 });
  const current = await db.downloadRelease.findUnique({ where: { id: body.id } });
  if (!current) return NextResponse.json({ error: "Rilis tidak ditemukan." }, { status: 404 });
  const next = {
    productId: body.productId ?? current.productId,
    locale: body.locale ?? current.locale,
    platform: body.platform ?? current.platform,
    version: body.version ?? current.version,
    downloadUrl: body.downloadUrl ?? current.downloadUrl,
    fileName: body.fileName ?? current.fileName,
    sizeBytes: body.sizeBytes ?? current.sizeBytes,
    checksum: body.checksum ?? current.checksum,
    systemRequirements: body.systemRequirements ?? current.systemRequirements,
    installationGuide: body.installationGuide ?? current.installationGuide,
    faq: body.faq ?? current.faq,
    releaseNotes: body.releaseNotes ?? current.releaseNotes,
    isPublished: body.isPublished ?? current.isPublished,
    releasedAt: body.releasedAt ?? current.releasedAt?.toISOString() ?? null,
  };
  if (!validPayload(next))
    return NextResponse.json({ error: "Data rilis tidak valid." }, { status: 400 });
  if (
    body.isPublished !== undefined &&
    body.isPublished !== current.isPublished &&
    !hasPermission(user, "content.publish")
  )
    return NextResponse.json({ error: "Tidak memiliki izin publikasi." }, { status: 403 });
  if (
    body.productId &&
    body.productId !== current.productId &&
    !(await db.product.findUnique({
      where: { id: body.productId as string },
      select: { id: true },
    }))
  )
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 400 });
  try {
    const release = await db.downloadRelease.update({
      where: { id: body.id },
      data: {
        ...(body.productId !== undefined ? { productId: body.productId } : {}),
        ...(body.locale !== undefined ? { locale: body.locale } : {}),
        ...(body.platform !== undefined ? { platform: body.platform } : {}),
        ...(body.version !== undefined ? { version: body.version } : {}),
        ...(body.downloadUrl !== undefined ? { downloadUrl: body.downloadUrl } : {}),
        ...(body.fileName !== undefined ? { fileName: body.fileName || null } : {}),
        ...(body.sizeBytes !== undefined ? { sizeBytes: body.sizeBytes } : {}),
        ...(body.checksum !== undefined ? { checksum: body.checksum || null } : {}),
        ...(body.systemRequirements !== undefined
          ? { systemRequirements: body.systemRequirements }
          : {}),
        ...(body.installationGuide !== undefined
          ? { installationGuide: body.installationGuide }
          : {}),
        ...(body.faq !== undefined ? { faq: body.faq } : {}),
        ...(body.releaseNotes !== undefined ? { releaseNotes: body.releaseNotes || null } : {}),
        ...(body.isPublished !== undefined ? { isPublished: body.isPublished } : {}),
        ...(body.releasedAt !== undefined
          ? {
              releasedAt: body.releasedAt
                ? new Date(body.releasedAt)
                : body.isPublished === true
                  ? new Date()
                  : null,
            }
          : body.isPublished === true && !current.isPublished
            ? { releasedAt: new Date() }
            : {}),
      },
      include,
    });
    await writeAuditLog({
      action:
        release.isPublished !== current.isPublished && release.isPublished ? "PUBLISH" : "UPDATE",
      entityType: "DownloadRelease",
      entityId: release.id,
      userId: user.id,
    });
    const revalidation = await revalidatePublicWebsite({
      reason:
        release.isPublished !== current.isPublished
          ? release.isPublished
            ? "download-published"
            : "download-unpublished"
          : "download-updated",
      entityType: "DownloadRelease",
      entityId: release.id,
    });
    return NextResponse.json({ release, revalidation });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json(
        { error: "Versi ini sudah terdaftar untuk platform tersebut." },
        { status: 409 },
      );
    throw error;
  }
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.delete"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID rilis wajib diisi." }, { status: 400 });
  if (!(await db.downloadRelease.findUnique({ where: { id }, select: { id: true } })))
    return NextResponse.json({ error: "Rilis tidak ditemukan." }, { status: 404 });
  await db.downloadRelease.delete({ where: { id } });
  await writeAuditLog({
    action: "DELETE",
    entityType: "DownloadRelease",
    entityId: id,
    userId: user.id,
  });
  const revalidation = await revalidatePublicWebsite({
    reason: "download-deleted",
    entityType: "DownloadRelease",
    entityId: id,
  });
  return NextResponse.json({ ok: true, revalidation });
}
