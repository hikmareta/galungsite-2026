import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { validatePageSections } from "@galung/types";
import type { Prisma } from "@galung/database";
import { revalidatePublicWebsite } from "../../../lib/revalidate-web";

type Context = { params: Promise<{ id: string }> };
const isLocale = (value: unknown): value is "id" | "en" => value === "id" || value === "en";
const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export async function GET(_request: Request, context: Context) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.read"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const { id } = await context.params;
  const page = await db.page.findUnique({ where: { id }, include: { translations: true } });
  return page
    ? NextResponse.json({ page })
    : NextResponse.json({ error: "Halaman tidak ditemukan." }, { status: 404 });
}

export async function PATCH(request: Request, context: Context) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body))
    return NextResponse.json({ error: "Data halaman tidak valid." }, { status: 400 });
  const allowedFields = new Set([
    "title",
    "description",
    "seoTitle",
    "seoDescription",
    "sections",
    "slug",
    "locale",
    "key",
    "status",
    "isPublished",
  ]);
  if (Object.keys(body).some((field) => !allowedFields.has(field)))
    return NextResponse.json(
      { error: "Payload berisi field yang tidak dikenal." },
      { status: 400 },
    );
  if (body.locale !== undefined && !isLocale(body.locale))
    return NextResponse.json({ error: "Bahasa halaman tidak valid." }, { status: 400 });
  if (body.title !== undefined && (typeof body.title !== "string" || !body.title.trim()))
    return NextResponse.json({ error: "Judul wajib diisi." }, { status: 400 });
  if (
    body.description !== undefined &&
    body.description !== null &&
    typeof body.description !== "string"
  )
    return NextResponse.json({ error: "Deskripsi halaman tidak valid." }, { status: 400 });
  for (const [field, maxLength] of [
    ["seoTitle", 200],
    ["seoDescription", 320],
  ] as const) {
    if (body[field] !== undefined && body[field] !== null && typeof body[field] !== "string")
      return NextResponse.json({ error: `${field} tidak valid.` }, { status: 400 });
    if (typeof body[field] === "string" && body[field].length > maxLength)
      return NextResponse.json(
        { error: `${field} melebihi ${maxLength} karakter.` },
        { status: 400 },
      );
  }
  if (body.slug !== undefined && typeof body.slug !== "string")
    return NextResponse.json({ error: "Slug halaman tidak valid." }, { status: 400 });
  if (body.key !== undefined && (typeof body.key !== "string" || !body.key.trim()))
    return NextResponse.json({ error: "Key halaman tidak valid." }, { status: 400 });
  if (body.isPublished !== undefined && typeof body.isPublished !== "boolean")
    return NextResponse.json({ error: "Status publikasi bahasa tidak valid." }, { status: 400 });
  const page = await db.page.findUnique({ where: { id }, include: { translations: true } });
  if (!page) return NextResponse.json({ error: "Halaman tidak ditemukan." }, { status: 404 });
  const locale = isLocale(body.locale) ? body.locale : (page.translations[0]?.locale ?? "id");
  const translation = page.translations.find((item) => item.locale === locale);
  const updatingContent = [
    "title",
    "description",
    "seoTitle",
    "seoDescription",
    "sections",
    "slug",
    "locale",
    "key",
  ].some((field) => field in body);
  const updatingStatus = "status" in body;
  const updatingPublication = "isPublished" in body;
  if (!updatingContent && !updatingStatus && !updatingPublication)
    return NextResponse.json({ error: "Tidak ada perubahan untuk disimpan." }, { status: 400 });
  if (
    (updatingContent && !hasPermission(user, "content.update")) ||
    ((updatingStatus || updatingPublication) && !hasPermission(user, "content.publish"))
  ) {
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  }

  const candidate = body.sections === undefined ? undefined : validatePageSections(body.sections);
  if (candidate && !candidate.success)
    return NextResponse.json({ error: candidate.error }, { status: 400 });
  const title = typeof body.title === "string" ? body.title.trim() : translation?.title;
  if (updatingContent && (!title || !title.length))
    return NextResponse.json({ error: "Judul wajib diisi." }, { status: 400 });
  const slug = typeof body.slug === "string" ? slugify(body.slug) : translation?.slug;
  if (updatingContent && (!slug || !slug.length))
    return NextResponse.json({ error: "Slug tidak valid." }, { status: 400 });
  if (updatingPublication && !translation)
    return NextResponse.json(
      { error: "Buat terjemahan sebelum mengatur status publikasinya." },
      { status: 400 },
    );
  const allowedStatuses = ["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"];
  if (
    updatingStatus &&
    (typeof body.status !== "string" || !allowedStatuses.includes(body.status))
  ) {
    return NextResponse.json({ error: "Status halaman tidak valid." }, { status: 400 });
  }

  try {
    const version =
      updatingContent && translation
        ? (await db.contentRevision.count({ where: { entityType: "Page", entityId: id } })) + 1
        : null;
    const updated = await db.$transaction(async (tx) => {
      if (updatingContent && translation && version !== null) {
        await tx.contentRevision.create({
          data: {
            entityType: "Page",
            entityId: id,
            version,
            snapshot: {
              locale: translation.locale,
              title: translation.title,
              slug: translation.slug,
              description: translation.description,
              seoTitle: translation.seoTitle,
              seoDescription: translation.seoDescription,
              isPublished: translation.isPublished,
              sections: translation.sections,
            },
            authorId: user.id,
          },
        });
      }
      const status = updatingStatus ? body.status : page.status;
      const translated =
        updatingContent || updatingPublication
          ? await tx.pageTranslation.upsert({
              where: { pageId_locale: { pageId: id, locale } },
              create: {
                pageId: id,
                locale,
                title: title!,
                slug: slug!,
                description:
                  body.description === null
                    ? null
                    : typeof body.description === "string"
                      ? body.description.trim() || null
                      : null,
                seoTitle: typeof body.seoTitle === "string" ? body.seoTitle.trim() || null : null,
                seoDescription:
                  typeof body.seoDescription === "string"
                    ? body.seoDescription.trim() || null
                    : null,
                isPublished:
                  typeof body.isPublished === "boolean"
                    ? body.isPublished
                    : page.status === "PUBLISHED",
                sections: (candidate?.success ? candidate.data : []) as Prisma.InputJsonValue,
              },
              update: {
                title: title!,
                slug: slug!,
                ...(body.description === null
                  ? { description: null }
                  : typeof body.description === "string"
                    ? { description: body.description.trim() || null }
                    : {}),
                ...(body.seoTitle === null
                  ? { seoTitle: null }
                  : typeof body.seoTitle === "string"
                    ? { seoTitle: body.seoTitle.trim() || null }
                    : {}),
                ...(body.seoDescription === null
                  ? { seoDescription: null }
                  : typeof body.seoDescription === "string"
                    ? { seoDescription: body.seoDescription.trim() || null }
                    : {}),
                ...(typeof body.isPublished === "boolean" ? { isPublished: body.isPublished } : {}),
                ...(candidate?.success
                  ? { sections: candidate.data as Prisma.InputJsonValue }
                  : {}),
              },
            })
          : null;
      const publishedAt =
        status === "PUBLISHED" && page.status !== "PUBLISHED" ? new Date() : page.publishedAt;
      if (updatingStatus) {
        await tx.pageTranslation.updateMany({
          where: { pageId: id },
          data: { isPublished: status === "PUBLISHED" },
        });
      }
      const updatedPage = await tx.page.update({
        where: { id },
        data: {
          ...(typeof body.key === "string" ? { key: body.key.trim() } : {}),
          ...(updatingStatus
            ? {
                status: status as "DRAFT" | "IN_REVIEW" | "APPROVED" | "PUBLISHED" | "ARCHIVED",
                publishedAt,
              }
            : {}),
        },
        include: { translations: true },
      });
      return { page: updatedPage, translation: translated };
    });
    if (updatingStatus) {
      await writeAuditLog({
        action: updated.page.status === "PUBLISHED" ? "PUBLISH" : "UPDATE",
        entityType: "Page",
        entityId: id,
        userId: user.id,
        metadata: { status: updated.page.status },
      });
    }
    if (updatingContent)
      await writeAuditLog({
        action: "UPDATE",
        entityType: "Page",
        entityId: id,
        userId: user.id,
        metadata: { version, locale },
      });
    const revalidation = await revalidatePublicWebsite({
      reason: updatingStatus ? "page-status-changed" : "page-updated",
      entityType: "Page",
      entityId: id,
    });
    return NextResponse.json({ ...updated, version, revalidation });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json(
        { error: "Key atau slug sudah digunakan pada bahasa tersebut." },
        { status: 409 },
      );
    throw error;
  }
}

export async function DELETE(_request: Request, context: Context) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.delete"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const { id } = await context.params;
  const page = await db.page.findUnique({ where: { id } });
  if (!page) return NextResponse.json({ error: "Halaman tidak ditemukan." }, { status: 404 });
  await db.page.delete({ where: { id } });
  await writeAuditLog({ action: "DELETE", entityType: "Page", entityId: id, userId: user.id });
  const revalidation = await revalidatePublicWebsite({
    reason: "page-deleted",
    entityType: "Page",
    entityId: id,
  });
  return NextResponse.json({ ok: true, revalidation });
}
