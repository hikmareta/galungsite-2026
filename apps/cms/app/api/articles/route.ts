import { NextResponse } from "next/server";
import type { Prisma } from "@galung/database";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { sanitizeArticleHtml } from "../../../lib/article-content";
import { revalidatePublicWebsite } from "../../lib/revalidate-web";

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const isLocale = (value: unknown): value is "id" | "en" => value === "id" || value === "en";
const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.every((item): item is string => typeof item === "string") &&
  new Set(value).size === value.length;
const include = {
  translations: true,
  author: { select: { id: true, name: true } },
  categories: { include: { category: true } },
  tags: { include: { tag: true } },
  featuredImage: { select: { id: true, url: true, filename: true, altText: true } },
  relatedTo: { select: { id: true, translations: { select: { title: true, locale: true } } } },
} satisfies Prisma.PostInclude;

export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.read"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const articles = await db.post.findMany({ orderBy: { updatedAt: "desc" }, include });
  return NextResponse.json({ articles });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.create"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const allowedFields = new Set([
    "locale",
    "title",
    "slug",
    "excerpt",
    "html",
    "seoTitle",
    "seoDescription",
    "publishedAt",
    "featuredImageId",
    "categoryIds",
    "tagIds",
    "relatedIds",
    "isPublished",
  ]);
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((field) => !allowedFields.has(field)) ||
    typeof body.title !== "string" ||
    !body.title.trim() ||
    body.title.trim().length > 200 ||
    !isLocale(body.locale)
  ) {
    return NextResponse.json({ error: "Judul dan bahasa artikel wajib diisi." }, { status: 400 });
  }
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
  if (typeof body.html === "string" && body.html.length > 300_000)
    return NextResponse.json({ error: "Konten artikel melebihi batas ukuran." }, { status: 413 });
  for (const field of ["categoryIds", "tagIds", "relatedIds"] as const) {
    if (body[field] !== undefined && !isStringArray(body[field]))
      return NextResponse.json({ error: `Daftar ${field} tidak valid.` }, { status: 400 });
  }
  if (
    body.featuredImageId !== undefined &&
    body.featuredImageId !== null &&
    typeof body.featuredImageId !== "string"
  )
    return NextResponse.json({ error: "Featured image tidak valid." }, { status: 400 });
  if (
    body.publishedAt !== undefined &&
    body.publishedAt !== null &&
    (typeof body.publishedAt !== "string" || Number.isNaN(Date.parse(body.publishedAt)))
  )
    return NextResponse.json({ error: "Tanggal publikasi tidak valid." }, { status: 400 });
  if (body.publishedAt && !hasPermission(user, "content.publish"))
    return NextResponse.json(
      { error: "Tidak memiliki izin mengatur tanggal publikasi." },
      { status: 403 },
    );
  if (body.isPublished !== undefined && typeof body.isPublished !== "boolean")
    return NextResponse.json({ error: "Status publikasi bahasa tidak valid." }, { status: 400 });
  if (body.isPublished === true && !hasPermission(user, "content.publish"))
    return NextResponse.json({ error: "Tidak memiliki izin publikasi." }, { status: 403 });
  const slug = slugify(typeof body.slug === "string" && body.slug.trim() ? body.slug : body.title);
  if (!slug || slug.length > 160)
    return NextResponse.json({ error: "Slug artikel tidak valid." }, { status: 400 });
  const translationData = {
    locale: body.locale,
    title: body.title.trim().slice(0, 200),
    slug,
    excerpt: typeof body.excerpt === "string" ? body.excerpt.trim().slice(0, 500) || null : null,
    body: { html: sanitizeArticleHtml(body.html) } as Prisma.InputJsonValue,
    seoTitle: typeof body.seoTitle === "string" ? body.seoTitle.trim().slice(0, 200) || null : null,
    seoDescription:
      typeof body.seoDescription === "string"
        ? body.seoDescription.trim().slice(0, 320) || null
        : null,
    isPublished: body.isPublished === true,
  };
  const categoryIds = (body.categoryIds as string[] | undefined) ?? [];
  const tagIds = (body.tagIds as string[] | undefined) ?? [];
  const relatedIds = (body.relatedIds as string[] | undefined) ?? [];
  if (
    (await db.category.count({ where: { id: { in: categoryIds } } })) !== categoryIds.length ||
    (await db.tag.count({ where: { id: { in: tagIds } } })) !== tagIds.length ||
    (await db.post.count({ where: { id: { in: relatedIds } } })) !== relatedIds.length
  ) {
    return NextResponse.json({ error: "Kategori atau tag tidak valid." }, { status: 400 });
  }
  const featuredImageId = typeof body.featuredImageId === "string" ? body.featuredImageId : null;
  if (featuredImageId) {
    const image = await db.media.findFirst({
      where: {
        id: featuredImageId,
        deletedAt: null,
        mimeType: { startsWith: "image/" },
        bucket: process.env.SUPABASE_PUBLIC_MEDIA_BUCKET ?? "public-media",
      },
    });
    if (!image)
      return NextResponse.json(
        { error: "Featured image publik tidak ditemukan." },
        { status: 400 },
      );
  }
  try {
    const post = await db.$transaction(
      async (tx) => {
        const created = await tx.post.create({
          data: {
            authorId: user.id,
            publishedAt: typeof body.publishedAt === "string" ? new Date(body.publishedAt) : null,
            featuredImageId,
            translations: { create: translationData },
            ...(categoryIds.length
              ? { categories: { create: categoryIds.map((categoryId) => ({ categoryId })) } }
              : {}),
            ...(tagIds.length ? { tags: { create: tagIds.map((tagId) => ({ tagId })) } } : {}),
            ...(relatedIds.length
              ? { relatedTo: { connect: relatedIds.map((id) => ({ id })) } }
              : {}),
          },
          include,
        });
        await tx.contentRevision.create({
          data: {
            entityType: "Post",
            entityId: created.id,
            version: 1,
            snapshot: {
              locale: body.locale,
              translation: translationData,
              status: created.status,
              publishedAt: created.publishedAt?.toISOString() ?? null,
              featuredImageId,
              categoryIds,
              tagIds,
              relatedIds,
            },
            authorId: user.id,
          },
        });
        return created;
      },
      { maxWait: 10_000, timeout: 30_000 },
    );
    await writeAuditLog({
      action: "CREATE",
      entityType: "Post",
      entityId: post.id,
      userId: user.id,
      metadata: { locale: body.locale },
    });
    const revalidation = await revalidatePublicWebsite({
      reason: "article-created",
      entityType: "Post",
      entityId: post.id,
    });
    return NextResponse.json({ article: post, revalidation }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json(
        { error: "Slug sudah digunakan untuk bahasa tersebut." },
        { status: 409 },
      );
    throw error;
  }
}
