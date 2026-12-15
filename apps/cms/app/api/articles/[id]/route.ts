import { NextResponse } from "next/server";
import type { Prisma } from "@galung/database";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { sanitizeArticleHtml } from "../../../../lib/article-content";
import { revalidatePublicWebsite } from "../../../lib/revalidate-web";

type Context = { params: Promise<{ id: string }> };
const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const include = {
  translations: true,
  author: { select: { id: true, name: true } },
  categories: { include: { category: true } },
  tags: { include: { tag: true } },
  featuredImage: { select: { id: true, url: true, filename: true, altText: true } },
  relatedTo: { select: { id: true, translations: { select: { title: true, locale: true } } } },
} satisfies Prisma.PostInclude;
const isLocale = (value: unknown): value is "id" | "en" => value === "id" || value === "en";
const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.every((item): item is string => typeof item === "string") &&
  new Set(value).size === value.length;

export async function GET(_request: Request, context: Context) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.read"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const { id } = await context.params;
  const article = await db.post.findUnique({ where: { id }, include });
  return article
    ? NextResponse.json({ article })
    : NextResponse.json({ error: "Artikel tidak ditemukan." }, { status: 404 });
}

export async function PATCH(request: Request, context: Context) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body))
    return NextResponse.json({ error: "Data artikel tidak valid." }, { status: 400 });
  if (Object.keys(body).length === 0)
    return NextResponse.json({ error: "Tidak ada perubahan untuk disimpan." }, { status: 400 });
  const allowed = new Set([
    "locale",
    "title",
    "slug",
    "excerpt",
    "html",
    "seoTitle",
    "seoDescription",
    "status",
    "publishedAt",
    "featuredImageId",
    "categoryIds",
    "tagIds",
    "relatedIds",
    "isPublished",
  ]);
  if (Object.keys(body).some((key) => !allowed.has(key)))
    return NextResponse.json(
      { error: "Payload berisi field yang tidak dikenal." },
      { status: 400 },
    );
  if (typeof body.html === "string" && body.html.length > 300_000)
    return NextResponse.json({ error: "Konten artikel melebihi batas ukuran." }, { status: 413 });
  if (body.locale !== undefined && !isLocale(body.locale))
    return NextResponse.json({ error: "Bahasa artikel tidak valid." }, { status: 400 });
  if (body.isPublished !== undefined && typeof body.isPublished !== "boolean")
    return NextResponse.json({ error: "Status publikasi bahasa tidak valid." }, { status: 400 });
  if (
    body.title !== undefined &&
    (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 200)
  )
    return NextResponse.json({ error: "Judul artikel wajib diisi." }, { status: 400 });
  if (body.slug !== undefined && typeof body.slug !== "string")
    return NextResponse.json({ error: "Slug artikel tidak valid." }, { status: 400 });
  if (body.excerpt !== undefined && body.excerpt !== null && typeof body.excerpt !== "string")
    return NextResponse.json({ error: "Ringkasan artikel tidak valid." }, { status: 400 });
  if (typeof body.excerpt === "string" && body.excerpt.length > 500)
    return NextResponse.json(
      { error: "Ringkasan artikel melebihi 500 karakter." },
      { status: 400 },
    );
  if (body.html !== undefined && typeof body.html !== "string")
    return NextResponse.json({ error: "Konten artikel tidak valid." }, { status: 400 });
  for (const field of ["seoTitle", "seoDescription"] as const) {
    const maxLength = field === "seoTitle" ? 200 : 320;
    if (body[field] !== undefined && body[field] !== null && typeof body[field] !== "string")
      return NextResponse.json({ error: `${field} tidak valid.` }, { status: 400 });
    if (typeof body[field] === "string" && body[field].length > maxLength)
      return NextResponse.json(
        { error: `${field} melebihi ${maxLength} karakter.` },
        { status: 400 },
      );
  }
  if (
    body.status !== undefined &&
    !["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"].includes(body.status)
  )
    return NextResponse.json({ error: "Status artikel tidak valid." }, { status: 400 });
  for (const field of ["categoryIds", "tagIds", "relatedIds"] as const) {
    if (body[field] !== undefined && !isStringArray(body[field])) {
      return NextResponse.json({ error: `Daftar ${field} tidak valid.` }, { status: 400 });
    }
  }
  if (
    body.featuredImageId !== undefined &&
    body.featuredImageId !== null &&
    typeof body.featuredImageId !== "string"
  )
    return NextResponse.json({ error: "Featured image tidak valid." }, { status: 400 });
  const post = await db.post.findUnique({
    where: { id },
    include: {
      translations: true,
      categories: true,
      tags: true,
      relatedTo: { select: { id: true } },
    },
  });
  if (!post) return NextResponse.json({ error: "Artikel tidak ditemukan." }, { status: 404 });
  const locale = isLocale(body.locale) ? body.locale : (post.translations[0]?.locale ?? "id");
  const current = post.translations.find((translation) => translation.locale === locale);
  const statusChanged = body.status !== undefined && body.status !== post.status;
  const contentChanged = Object.keys(body).some(
    (key) => key !== "status" && key !== "publishedAt" && key !== "isPublished",
  );
  const publicationChanged = "isPublished" in body;
  if (statusChanged && !hasPermission(user, "content.publish"))
    return NextResponse.json({ error: "Tidak memiliki izin publikasi." }, { status: 403 });
  if (contentChanged && !hasPermission(user, "content.update"))
    return NextResponse.json({ error: "Tidak memiliki izin mengubah artikel." }, { status: 403 });
  if (publicationChanged && !hasPermission(user, "content.publish"))
    return NextResponse.json({ error: "Tidak memiliki izin publikasi." }, { status: 403 });
  if (publicationChanged && !current)
    return NextResponse.json(
      { error: "Buat terjemahan sebelum mengatur status publikasinya." },
      { status: 400 },
    );
  if (
    body.publishedAt !== undefined &&
    body.publishedAt !== null &&
    (typeof body.publishedAt !== "string" || Number.isNaN(Date.parse(body.publishedAt)))
  )
    return NextResponse.json({ error: "Tanggal publikasi tidak valid." }, { status: 400 });
  if (body.publishedAt !== undefined && !hasPermission(user, "content.publish"))
    return NextResponse.json(
      { error: "Tidak memiliki izin mengatur tanggal publikasi." },
      { status: 403 },
    );
  const nextStatus = body.status ?? post.status;
  const publishAt =
    body.publishedAt === undefined
      ? post.publishedAt
      : typeof body.publishedAt === "string"
        ? new Date(body.publishedAt)
        : null;
  if (nextStatus === "PUBLISHED" && publishAt && publishAt.getTime() > Date.now()) {
    return NextResponse.json(
      { error: "Tanggal publikasi tidak boleh berada di masa depan." },
      { status: 400 },
    );
  }

  const relatedIds = body.relatedIds as string[] | undefined;
  if (
    relatedIds &&
    (relatedIds.includes(id) ||
      (await db.post.count({ where: { id: { in: relatedIds } } })) !== relatedIds.length)
  ) {
    return NextResponse.json({ error: "Artikel terkait tidak valid." }, { status: 400 });
  }
  if (body.featuredImageId) {
    const media = await db.media.findFirst({
      where: {
        id: body.featuredImageId,
        deletedAt: null,
        bucket: process.env.SUPABASE_PUBLIC_MEDIA_BUCKET ?? "public-media",
      },
    });
    if (!media || !media.mimeType.startsWith("image/"))
      return NextResponse.json(
        { error: "Featured image publik tidak ditemukan." },
        { status: 400 },
      );
  }
  const categoryIds = body.categoryIds as string[] | undefined;
  const tagIds = body.tagIds as string[] | undefined;
  if (
    categoryIds &&
    (await db.category.count({ where: { id: { in: categoryIds } } })) !== categoryIds.length
  )
    return NextResponse.json({ error: "Kategori tidak valid." }, { status: 400 });
  if (tagIds && (await db.tag.count({ where: { id: { in: tagIds } } })) !== tagIds.length)
    return NextResponse.json({ error: "Tag tidak valid." }, { status: 400 });
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 200) : current?.title;
  const slug = typeof body.slug === "string" ? slugify(body.slug) : current?.slug;
  if (contentChanged && (!title || !slug || slug.length > 160))
    return NextResponse.json({ error: "Judul dan slug wajib diisi." }, { status: 400 });
  const version =
    (await db.contentRevision.count({ where: { entityType: "Post", entityId: id } })) + 1;
  try {
    const updated = await db.$transaction(
      async (tx) => {
        await tx.contentRevision.create({
          data: {
            entityType: "Post",
            entityId: id,
            version,
            snapshot: {
              locale,
              translation: current ?? null,
              status: post.status,
              publishedAt: post.publishedAt,
              featuredImageId: post.featuredImageId,
              categoryIds: post.categories.map(({ categoryId }) => categoryId),
              tagIds: post.tags.map(({ tagId }) => tagId),
              relatedIds: post.relatedTo.map(({ id: relatedId }) => relatedId),
            },
            authorId: user.id,
          },
        });
        if (contentChanged || publicationChanged) {
          await tx.postTranslation.upsert({
            where: { postId_locale: { postId: id, locale } },
            create: {
              postId: id,
              locale,
              title: title!,
              slug: slug!,
              excerpt:
                typeof body.excerpt === "string" ? body.excerpt.trim().slice(0, 500) || null : null,
              body: { html: sanitizeArticleHtml(body.html) },
              seoTitle:
                typeof body.seoTitle === "string"
                  ? body.seoTitle.trim().slice(0, 200) || null
                  : null,
              seoDescription:
                typeof body.seoDescription === "string"
                  ? body.seoDescription.trim().slice(0, 320) || null
                  : null,
              isPublished:
                typeof body.isPublished === "boolean"
                  ? body.isPublished
                  : post.status === "PUBLISHED",
            },
            update: {
              title: title!,
              slug: slug!,
              ...(typeof body.excerpt === "string"
                ? { excerpt: body.excerpt.trim().slice(0, 500) || null }
                : {}),
              ...(body.html !== undefined
                ? { body: { html: sanitizeArticleHtml(body.html) } }
                : {}),
              ...(typeof body.seoTitle === "string"
                ? { seoTitle: body.seoTitle.trim().slice(0, 200) || null }
                : {}),
              ...(typeof body.seoDescription === "string"
                ? { seoDescription: body.seoDescription.trim().slice(0, 320) || null }
                : {}),
              ...(typeof body.isPublished === "boolean"
                ? { isPublished: body.isPublished }
                : {}),
            },
          });
        }
        const nextStatus = body.status ?? post.status;
        const publishedAt =
          body.publishedAt !== undefined
            ? typeof body.publishedAt === "string" && !Number.isNaN(Date.parse(body.publishedAt))
              ? new Date(body.publishedAt)
              : null
            : nextStatus === "PUBLISHED" && post.status !== "PUBLISHED"
              ? new Date()
              : post.publishedAt;
        if (body.status !== undefined) {
          await tx.postTranslation.updateMany({
            where: { postId: id },
            data: { isPublished: nextStatus === "PUBLISHED" },
          });
        }
        return tx.post.update({
          where: { id },
          data: {
            ...(body.status !== undefined ? { status: nextStatus } : {}),
            ...(body.status !== undefined || body.publishedAt !== undefined
              ? {
                  publishedAt:
                    nextStatus === "PUBLISHED"
                      ? (publishedAt ?? new Date())
                      : body.publishedAt
                        ? new Date(body.publishedAt)
                        : null,
                }
              : {}),
            ...(body.featuredImageId !== undefined
              ? { featuredImageId: body.featuredImageId }
              : {}),
            ...(categoryIds
              ? {
                  categories: {
                    deleteMany: {},
                    create: categoryIds.map((categoryId) => ({
                      category: { connect: { id: categoryId } },
                    })),
                  },
                }
              : {}),
            ...(tagIds
              ? {
                  tags: {
                    deleteMany: {},
                    create: tagIds.map((tagId) => ({ tag: { connect: { id: tagId } } })),
                  },
                }
              : {}),
            ...(relatedIds
              ? { relatedTo: { set: relatedIds.map((relatedId) => ({ id: relatedId })) } }
              : {}),
          },
          include,
        });
      },
      { maxWait: 10_000, timeout: 30_000 },
    );
    if (statusChanged)
      await writeAuditLog({
        action: updated.status === "PUBLISHED" ? "PUBLISH" : "UPDATE",
        entityType: "Post",
        entityId: id,
        userId: user.id,
        metadata: { status: updated.status },
      });
    if (contentChanged)
      await writeAuditLog({
        action: "UPDATE",
        entityType: "Post",
        entityId: id,
        userId: user.id,
        metadata: { locale, version },
      });
    const revalidation = await revalidatePublicWebsite({
      reason: statusChanged ? "article-status-changed" : "article-updated",
      entityType: "Post",
      entityId: id,
    });
    return NextResponse.json({ article: updated, version, revalidation });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json(
        { error: "Slug sudah digunakan untuk bahasa tersebut." },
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
  if (!(await db.post.findUnique({ where: { id }, select: { id: true } })))
    return NextResponse.json({ error: "Artikel tidak ditemukan." }, { status: 404 });
  await db.$transaction(
    async (tx) => {
      await tx.contentRevision.deleteMany({ where: { entityType: "Post", entityId: id } });
      await tx.post.delete({ where: { id } });
    },
    { maxWait: 10_000, timeout: 30_000 },
  );
  await writeAuditLog({ action: "DELETE", entityType: "Post", entityId: id, userId: user.id });
  const revalidation = await revalidatePublicWebsite({
    reason: "article-deleted",
    entityType: "Post",
    entityId: id,
  });
  return NextResponse.json({ ok: true, revalidation });
}
