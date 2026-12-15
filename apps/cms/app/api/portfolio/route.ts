import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { revalidatePublicWebsite } from "../../lib/revalidate-web";

const locales = ["id", "en"] as const;
const statuses = ["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"] as const;
const include = {
  translations: { orderBy: { locale: "asc" as const } },
  coverImage: { select: { id: true, url: true, altText: true, filename: true } },
  gallery: {
    orderBy: { sortOrder: "asc" as const },
    include: { media: { select: { id: true, url: true, altText: true, filename: true } } },
  },
};
const isText = (value: unknown, max: number) =>
  typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;
const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function validTranslations(value: unknown): value is Array<Record<string, unknown>> {
  if (!Array.isArray(value) || !value.length || value.length > 2) return false;
  const seen = new Set<string>();
  return value.every((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    const translation = item as Record<string, unknown>;
    if (
      !locales.includes(translation.locale as (typeof locales)[number]) ||
      seen.has(String(translation.locale))
    )
      return false;
    if (!isText(translation.title, 200) || !isText(translation.slug, 160)) return false;
    if (!slugify(translation.slug as string)) return false;
    for (const field of ["excerpt", "description", "seoTitle", "seoDescription"]) {
      const max = field === "description" ? 30_000 : field === "seoDescription" ? 320 : 500;
      if (
        translation[field] !== undefined &&
        translation[field] !== null &&
        typeof translation[field] !== "string"
      )
        return false;
      if (typeof translation[field] === "string" && (translation[field] as string).length > max)
        return false;
    }
    if (
      translation.isPublished !== undefined &&
      typeof translation.isPublished !== "boolean"
    )
      return false;
    seen.add(String(translation.locale));
    return true;
  });
}

function validGallery(value: unknown): value is Array<Record<string, unknown>> {
  if (!Array.isArray(value) || value.length > 40) return false;
  const ids = new Set<string>();
  return value.every((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    const entry = item as Record<string, unknown>;
    if (typeof entry.mediaId !== "string" || ids.has(entry.mediaId)) return false;
    if (
      entry.altText !== undefined &&
      entry.altText !== null &&
      (typeof entry.altText !== "string" || entry.altText.length > 500)
    )
      return false;
    if (
      entry.caption !== undefined &&
      entry.caption !== null &&
      (typeof entry.caption !== "string" || entry.caption.length > 500)
    )
      return false;
    ids.add(entry.mediaId);
    return true;
  });
}

async function validImages(ids: string[]) {
  const uniqueIds = [...new Set(ids)];
  if (!uniqueIds.length) return true;
  const found = await db.media.findMany({
    where: {
      id: { in: uniqueIds },
      deletedAt: null,
      mimeType: { startsWith: "image/" },
      bucket: process.env.SUPABASE_PUBLIC_MEDIA_BUCKET ?? "public-media",
    },
    select: { id: true },
  });
  return found.length === uniqueIds.length;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.read"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  return NextResponse.json({
    projects: await db.portfolioProject.findMany({ orderBy: { updatedAt: "desc" }, include }),
  });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.create"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const allowed = new Set([
    "status",
    "category",
    "year",
    "coverImageId",
    "gallery",
    "translations",
  ]);
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !allowed.has(key))
  )
    return NextResponse.json({ error: "Data portfolio tidak valid." }, { status: 400 });
  const status = body.status ?? "DRAFT";
  if (
    !statuses.includes(status) ||
    !validTranslations(body.translations) ||
    !validGallery(body.gallery ?? [])
  )
    return NextResponse.json(
      { error: "Status, terjemahan, atau galeri tidak valid." },
      { status: 400 },
    );
  if (
    body.category !== undefined &&
    body.category !== null &&
    (typeof body.category !== "string" || body.category.length > 120)
  )
    return NextResponse.json({ error: "Kategori project tidak valid." }, { status: 400 });
  if (
    body.year !== undefined &&
    body.year !== null &&
    (!Number.isInteger(body.year) || body.year < 1500 || body.year > 2200)
  )
    return NextResponse.json({ error: "Tahun project tidak valid." }, { status: 400 });
  if (status === "PUBLISHED" && !hasPermission(user, "content.publish"))
    return NextResponse.json({ error: "Tidak memiliki izin publikasi." }, { status: 403 });
  const coverId = typeof body.coverImageId === "string" ? body.coverImageId : null;
  const gallery = (body.gallery ?? []) as Array<Record<string, unknown>>;
  if (
    !(await validImages([
      ...(coverId ? [coverId] : []),
      ...gallery.map((image) => image.mediaId as string),
    ]))
  )
    return NextResponse.json(
      { error: "Cover dan galeri hanya dapat memakai media gambar publik yang aktif." },
      { status: 400 },
    );
  try {
    const project = await db.portfolioProject.create({
      data: {
        status,
        publishedAt: status === "PUBLISHED" ? new Date() : null,
        category: typeof body.category === "string" ? body.category.trim() || null : null,
        year: body.year ?? null,
        coverImageId: coverId,
        translations: {
          create: (body.translations as Array<Record<string, unknown>>).map((translation) => ({
            locale: translation.locale as (typeof locales)[number],
            title: (translation.title as string).trim(),
            slug: slugify(translation.slug as string),
            excerpt:
              typeof translation.excerpt === "string" ? translation.excerpt.trim() || null : null,
            description:
              typeof translation.description === "string"
                ? translation.description.trim() || null
                : null,
            seoTitle:
              typeof translation.seoTitle === "string" ? translation.seoTitle.trim() || null : null,
            seoDescription:
              typeof translation.seoDescription === "string"
                ? translation.seoDescription.trim() || null
                : null,
            isPublished: status === "PUBLISHED" && translation.isPublished !== false,
          })),
        },
        gallery: {
          create: gallery.map((image, sortOrder) => ({
            mediaId: image.mediaId as string,
            sortOrder,
            altText: typeof image.altText === "string" ? image.altText.trim() || null : null,
            caption: typeof image.caption === "string" ? image.caption.trim() || null : null,
          })),
        },
      },
      include,
    });
    await writeAuditLog({
      action: status === "PUBLISHED" ? "PUBLISH" : "CREATE",
      entityType: "PortfolioProject",
      entityId: project.id,
      userId: user.id,
    });
    const revalidation = await revalidatePublicWebsite({
      reason: status === "PUBLISHED" ? "portfolio-published" : "portfolio-created",
      entityType: "PortfolioProject",
      entityId: project.id,
    });
    return NextResponse.json({ project, revalidation }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json({ error: "Slug portfolio sudah dipakai." }, { status: 409 });
    throw error;
  }
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.update"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string")
    return NextResponse.json({ error: "ID project wajib diisi." }, { status: 400 });
  const allowed = new Set([
    "id",
    "status",
    "category",
    "year",
    "coverImageId",
    "gallery",
    "translations",
  ]);
  if (Object.keys(body).some((key) => !allowed.has(key)))
    return NextResponse.json({ error: "Payload portfolio tidak valid." }, { status: 400 });
  const current = await db.portfolioProject.findUnique({
    where: { id: body.id },
    select: { id: true, status: true },
  });
  if (!current) return NextResponse.json({ error: "Project tidak ditemukan." }, { status: 404 });
  if (body.status !== undefined && !statuses.includes(body.status))
    return NextResponse.json({ error: "Status project tidak valid." }, { status: 400 });
  if (
    body.status !== undefined &&
    body.status !== current.status &&
    !hasPermission(user, "content.publish")
  )
    return NextResponse.json({ error: "Tidak memiliki izin publikasi." }, { status: 403 });
  if (body.translations !== undefined && !validTranslations(body.translations))
    return NextResponse.json({ error: "Terjemahan portfolio tidak valid." }, { status: 400 });
  if (
    body.translations?.some(
      (translation: Record<string, unknown>) => translation.isPublished !== undefined,
    ) &&
    !hasPermission(user, "content.publish")
  )
    return NextResponse.json({ error: "Tidak memiliki izin publikasi." }, { status: 403 });
  if (body.gallery !== undefined && !validGallery(body.gallery))
    return NextResponse.json({ error: "Galeri portfolio tidak valid." }, { status: 400 });
  if (
    body.category !== undefined &&
    body.category !== null &&
    (typeof body.category !== "string" || body.category.length > 120)
  )
    return NextResponse.json({ error: "Kategori project tidak valid." }, { status: 400 });
  if (
    body.year !== undefined &&
    body.year !== null &&
    (!Number.isInteger(body.year) || body.year < 1500 || body.year > 2200)
  )
    return NextResponse.json({ error: "Tahun project tidak valid." }, { status: 400 });
  const coverId =
    body.coverImageId === undefined
      ? undefined
      : typeof body.coverImageId === "string"
        ? body.coverImageId
        : null;
  const gallery = body.gallery as Array<Record<string, unknown>> | undefined;
  if (
    !(await validImages([
      ...(coverId ? [coverId] : []),
      ...(gallery ?? []).map((image) => image.mediaId as string),
    ]))
  )
    return NextResponse.json(
      { error: "Cover dan galeri hanya dapat memakai media gambar publik yang aktif." },
      { status: 400 },
    );
  try {
    const project = await db.$transaction(
      async (tx) => {
        if (body.translations) {
          for (const translation of body.translations as Array<Record<string, unknown>>) {
            const locale = translation.locale as (typeof locales)[number];
            await tx.portfolioTranslation.upsert({
              where: { projectId_locale: { projectId: body.id, locale } },
              create: {
                projectId: body.id,
                locale,
                title: (translation.title as string).trim(),
                slug: slugify(translation.slug as string),
                excerpt:
                  typeof translation.excerpt === "string"
                    ? translation.excerpt.trim() || null
                    : null,
                description:
                  typeof translation.description === "string"
                    ? translation.description.trim() || null
                    : null,
                seoTitle:
                  typeof translation.seoTitle === "string"
                    ? translation.seoTitle.trim() || null
                    : null,
                seoDescription:
                  typeof translation.seoDescription === "string"
                    ? translation.seoDescription.trim() || null
                    : null,
                isPublished:
                  typeof translation.isPublished === "boolean"
                    ? translation.isPublished
                    : current.status === "PUBLISHED",
              },
              update: {
                title: (translation.title as string).trim(),
                slug: slugify(translation.slug as string),
                excerpt:
                  typeof translation.excerpt === "string"
                    ? translation.excerpt.trim() || null
                    : null,
                description:
                  typeof translation.description === "string"
                    ? translation.description.trim() || null
                    : null,
                seoTitle:
                  typeof translation.seoTitle === "string"
                    ? translation.seoTitle.trim() || null
                    : null,
                seoDescription:
                  typeof translation.seoDescription === "string"
                    ? translation.seoDescription.trim() || null
                    : null,
                ...(typeof translation.isPublished === "boolean"
                  ? { isPublished: translation.isPublished }
                  : {}),
              },
            });
          }
        }
        if (gallery) {
          await tx.portfolioImage.deleteMany({ where: { projectId: body.id } });
          if (gallery.length)
            await tx.portfolioImage.createMany({
              data: gallery.map((image, sortOrder) => ({
                projectId: body.id,
                mediaId: image.mediaId as string,
                sortOrder,
                altText: typeof image.altText === "string" ? image.altText.trim() || null : null,
                caption: typeof image.caption === "string" ? image.caption.trim() || null : null,
              })),
            });
        }
        const status = body.status ?? current.status;
        const statusChanged = status !== current.status;
        if (body.status !== undefined) {
          await tx.portfolioTranslation.updateMany({
            where: { projectId: body.id },
            data: { isPublished: body.status === "PUBLISHED" },
          });
        }
        return tx.portfolioProject.update({
          where: { id: body.id },
          data: {
            ...(statusChanged
              ? { status, publishedAt: status === "PUBLISHED" ? new Date() : null }
              : {}),
            ...(body.category !== undefined
              ? {
                  category: typeof body.category === "string" ? body.category.trim() || null : null,
                }
              : {}),
            ...(body.year !== undefined ? { year: body.year } : {}),
            ...(body.coverImageId !== undefined ? { coverImageId: coverId } : {}),
          },
          include,
        });
      },
      { maxWait: 10_000, timeout: 30_000 },
    );
    await writeAuditLog({
      action: body.status === "PUBLISHED" && current.status !== "PUBLISHED" ? "PUBLISH" : "UPDATE",
      entityType: "PortfolioProject",
      entityId: project.id,
      userId: user.id,
    });
    const revalidation = await revalidatePublicWebsite({
      reason: body.status === "PUBLISHED" ? "portfolio-published" : "portfolio-updated",
      entityType: "PortfolioProject",
      entityId: project.id,
    });
    return NextResponse.json({ project, revalidation });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json({ error: "Slug portfolio sudah dipakai." }, { status: 409 });
    throw error;
  }
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.delete"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID project wajib diisi." }, { status: 400 });
  if (!(await db.portfolioProject.findUnique({ where: { id }, select: { id: true } })))
    return NextResponse.json({ error: "Project tidak ditemukan." }, { status: 404 });
  await db.portfolioProject.delete({ where: { id } });
  await writeAuditLog({
    action: "DELETE",
    entityType: "PortfolioProject",
    entityId: id,
    userId: user.id,
  });
  const revalidation = await revalidatePublicWebsite({
    reason: "portfolio-deleted",
    entityType: "PortfolioProject",
    entityId: id,
  });
  return NextResponse.json({ ok: true, revalidation });
}
