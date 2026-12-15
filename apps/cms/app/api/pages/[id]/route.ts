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
    "sections",
    "slug",
    "locale",
    "key",
    "status",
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
  if (body.slug !== undefined && typeof body.slug !== "string")
    return NextResponse.json({ error: "Slug halaman tidak valid." }, { status: 400 });
  if (body.key !== undefined && (typeof body.key !== "string" || !body.key.trim()))
    return NextResponse.json({ error: "Key halaman tidak valid." }, { status: 400 });
  const page = await db.page.findUnique({ where: { id }, include: { translations: true } });
  if (!page) return NextResponse.json({ error: "Halaman tidak ditemukan." }, { status: 404 });
  const locale = isLocale(body.locale) ? body.locale : (page.translations[0]?.locale ?? "id");
  const translation = page.translations.find((item) => item.locale === locale);
  const updatingContent = ["title", "description", "sections", "slug", "locale", "key"].some(
    (field) => field in body,
  );
  const updatingStatus = "status" in body;
  if (!updatingContent && !updatingStatus)
    return NextResponse.json({ error: "Tidak ada perubahan untuk disimpan." }, { status: 400 });
  if (
    (updatingContent && !hasPermission(user, "content.update")) ||
    (updatingStatus && !hasPermission(user, "content.publish"))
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
              sections: translation.sections,
            },
            authorId: user.id,
          },
        });
      }
      const translated = updatingContent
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
              ...(candidate?.success ? { sections: candidate.data as Prisma.InputJsonValue } : {}),
            },
          })
        : null;
      const status = updatingStatus ? body.status : page.status;
      const publishedAt =
        status === "PUBLISHED" && page.status !== "PUBLISHED" ? new Date() : page.publishedAt;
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
    await revalidatePublicWebsite();
    return NextResponse.json({ ...updated, version });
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
  await revalidatePublicWebsite();
  return NextResponse.json({ ok: true });
}
