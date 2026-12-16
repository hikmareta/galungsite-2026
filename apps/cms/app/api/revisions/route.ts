import { NextResponse } from "next/server";
import type { Prisma } from "@galung/database";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { sanitizeArticleHtml } from "../../../lib/article-content";
import { revalidatePublicWebsite } from "../../lib/revalidate-web";

const REVISION_TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 15_000 };

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.read"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const url = new URL(request.url);
  const entityType = url.searchParams.get("entityType");
  const entityId = url.searchParams.get("entityId");
  if (!entityType || !entityId || !["Page", "Post"].includes(entityType))
    return NextResponse.json({ error: "Entity wajib diisi." }, { status: 400 });
  return NextResponse.json({
    revisions: await db.contentRevision.findMany({
      where: { entityType, entityId },
      orderBy: { version: "desc" },
      include: { author: { select: { name: true } } },
    }),
  });
}
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.update"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !["entityType", "entityId", "revisionId"].includes(key)) ||
    !["Page", "Post"].includes(body.entityType) ||
    typeof body.entityId !== "string" ||
    !body.entityId ||
    typeof body.revisionId !== "string" ||
    !body.revisionId
  )
    return NextResponse.json({ error: "Revision tidak valid." }, { status: 400 });
  const revision = await db.contentRevision.findUnique({ where: { id: body.revisionId } });
  if (
    !revision ||
    revision.entityType !== body.entityType ||
    revision.entityId !== body.entityId ||
    !revision.snapshot ||
    typeof revision.snapshot !== "object"
  )
    return NextResponse.json({ error: "Revision tidak ditemukan." }, { status: 404 });
  if (body.entityType === "Post") {
    const post = await db.post.findUnique({
      where: { id: body.entityId },
      include: {
        translations: true,
        categories: true,
        tags: true,
        relatedTo: { select: { id: true } },
      },
    });
    if (!post) return NextResponse.json({ error: "Artikel tidak ditemukan." }, { status: 404 });
    const snapshot = revision.snapshot as {
      locale?: unknown;
      translation?: unknown;
      status?: unknown;
      publishedAt?: unknown;
      featuredImageId?: unknown;
      categoryIds?: unknown;
      tagIds?: unknown;
      relatedIds?: unknown;
    };
    const locale = snapshot.locale;
    const translation = snapshot.translation as {
      title?: unknown;
      slug?: unknown;
      excerpt?: unknown;
      body?: unknown;
      seoTitle?: unknown;
      seoDescription?: unknown;
    } | null;
    if (
      !["id", "en"].includes(String(locale)) ||
      (translation &&
        (typeof translation.title !== "string" ||
          typeof translation.slug !== "string" ||
          !translation.body ||
          typeof translation.body !== "object"))
    ) {
      return NextResponse.json({ error: "Snapshot revisi artikel tidak valid." }, { status: 422 });
    }
    if (
      (snapshot.status === "PUBLISHED" ||
        post.status === "PUBLISHED" ||
        (snapshot.publishedAt !== null && snapshot.publishedAt !== undefined) ||
        post.publishedAt !== null) &&
      !hasPermission(user, "content.publish")
    )
      return NextResponse.json(
        { error: "Tidak memiliki izin memulihkan status atau tanggal publikasi." },
        { status: 403 },
      );
    const categoryIds = Array.isArray(snapshot.categoryIds)
      ? snapshot.categoryIds.filter((id): id is string => typeof id === "string")
      : [];
    const tagIds = Array.isArray(snapshot.tagIds)
      ? snapshot.tagIds.filter((id): id is string => typeof id === "string")
      : [];
    const relatedIds = Array.isArray(snapshot.relatedIds)
      ? snapshot.relatedIds.filter((id): id is string => typeof id === "string")
      : [];
    if (
      (await db.category.count({ where: { id: { in: categoryIds } } })) !== categoryIds.length ||
      (await db.tag.count({ where: { id: { in: tagIds } } })) !== tagIds.length ||
      (await db.post.count({ where: { id: { in: relatedIds } } })) !== relatedIds.length
    ) {
      return NextResponse.json(
        { error: "Sebagian relasi pada revisi sudah tidak tersedia." },
        { status: 409 },
      );
    }
    const featuredImageId =
      typeof snapshot.featuredImageId === "string" ? snapshot.featuredImageId : null;
    if (
      featuredImageId &&
      !(await db.media.findFirst({
        where: {
          id: featuredImageId,
          deletedAt: null,
          mimeType: { startsWith: "image/" },
          bucket: process.env.SUPABASE_PUBLIC_MEDIA_BUCKET ?? "public-media",
        },
        select: { id: true },
      }))
    )
      return NextResponse.json(
        { error: "Featured image revisi sudah tidak tersedia." },
        { status: 409 },
      );
    const version =
      (await db.contentRevision.count({ where: { entityType: "Post", entityId: post.id } })) + 1;
    try {
      const restored = await db.$transaction(async (tx) => {
        await tx.contentRevision.create({
          data: {
            entityType: "Post",
            entityId: post.id,
            version,
            snapshot: {
              locale: String(locale),
              translation: post.translations.find((item) => item.locale === locale)
                ? {
                    title: post.translations.find((item) => item.locale === locale)!.title,
                    slug: post.translations.find((item) => item.locale === locale)!.slug,
                    excerpt: post.translations.find((item) => item.locale === locale)!.excerpt,
                    body: post.translations.find((item) => item.locale === locale)!.body,
                    seoTitle: post.translations.find((item) => item.locale === locale)!.seoTitle,
                    seoDescription: post.translations.find((item) => item.locale === locale)!
                      .seoDescription,
                  }
                : null,
              status: post.status,
              publishedAt: post.publishedAt?.toISOString() ?? null,
              featuredImageId: post.featuredImageId,
              categoryIds: post.categories.map(({ categoryId }) => categoryId),
              tagIds: post.tags.map(({ tagId }) => tagId),
              relatedIds: post.relatedTo.map(({ id }) => id),
              restoredFrom: revision.id,
            } as Prisma.InputJsonValue,
            authorId: user.id,
          },
        });
        if (!translation) {
          await tx.postTranslation.deleteMany({
            where: { postId: post.id, locale: locale as "id" | "en" },
          });
        } else {
          const html =
            translation.body && typeof translation.body === "object" && "html" in translation.body
              ? (translation.body as { html?: unknown }).html
              : "";
          const safeBody = { html: sanitizeArticleHtml(html) } as Prisma.InputJsonValue;
          await tx.postTranslation.upsert({
            where: { postId_locale: { postId: post.id, locale: locale as "id" | "en" } },
            create: {
              postId: post.id,
              locale: locale as "id" | "en",
              title: translation.title as string,
              slug: translation.slug as string,
              excerpt: typeof translation.excerpt === "string" ? translation.excerpt : null,
              body: safeBody,
              seoTitle: typeof translation.seoTitle === "string" ? translation.seoTitle : null,
              seoDescription:
                typeof translation.seoDescription === "string" ? translation.seoDescription : null,
            },
            update: {
              title: translation.title as string,
              slug: translation.slug as string,
              excerpt: typeof translation.excerpt === "string" ? translation.excerpt : null,
              body: safeBody,
              seoTitle: typeof translation.seoTitle === "string" ? translation.seoTitle : null,
              seoDescription:
                typeof translation.seoDescription === "string" ? translation.seoDescription : null,
            },
          });
        }
        await tx.postCategory.deleteMany({ where: { postId: post.id } });
        await tx.postTag.deleteMany({ where: { postId: post.id } });
        if (categoryIds.length)
          await tx.postCategory.createMany({
            data: categoryIds.map((categoryId) => ({ postId: post.id, categoryId })),
          });
        if (tagIds.length)
          await tx.postTag.createMany({
            data: tagIds.map((tagId) => ({ postId: post.id, tagId })),
          });
        const restoredPublishedAt =
          typeof snapshot.publishedAt === "string" &&
          !Number.isNaN(Date.parse(snapshot.publishedAt))
            ? new Date(snapshot.publishedAt)
            : null;
        return tx.post.update({
          where: { id: post.id },
          data: {
            status: ["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"].includes(
              String(snapshot.status),
            )
              ? (snapshot.status as "DRAFT" | "IN_REVIEW" | "APPROVED" | "PUBLISHED" | "ARCHIVED")
              : "DRAFT",
            publishedAt: restoredPublishedAt,
            featuredImageId,
            relatedTo: { set: relatedIds.map((id) => ({ id })) },
          },
        });
      }, REVISION_TRANSACTION_OPTIONS);
      await writeAuditLog({
        action: restored.status === "PUBLISHED" ? "PUBLISH" : "UPDATE",
        entityType: "Post",
        entityId: post.id,
        userId: user.id,
        metadata: { operation: "RESTORE_REVISION", revisionId: revision.id, version },
      });
      const revalidation = await revalidatePublicWebsite({
        reason: "article-revision-restored",
        entityType: "Post",
        entityId: post.id,
      });
      return NextResponse.json({ post: restored, version, revalidation });
    } catch (error) {
      if ((error as { code?: string })?.code === "P2002")
        return NextResponse.json(
          { error: "Slug revisi sudah digunakan untuk bahasa tersebut." },
          { status: 409 },
        );
      throw error;
    }
  }
  const page = await db.page.findUnique({
    where: { id: body.entityId },
    include: { translations: true },
  });
  const translation = page?.translations[0];
  const snapshot = revision.snapshot as {
    title?: unknown;
    description?: unknown;
    sections?: unknown;
  };
  if (!translation || !Array.isArray(snapshot.sections) || typeof snapshot.title !== "string")
    return NextResponse.json({ error: "Snapshot tidak valid." }, { status: 422 });
  const title = snapshot.title;
  const description = typeof snapshot.description === "string" ? snapshot.description : null;
  const sections = snapshot.sections;
  const version =
    (await db.contentRevision.count({ where: { entityType: "Page", entityId: page.id } })) + 1;
  const result = await db.$transaction(async (tx) => {
    await tx.contentRevision.create({
      data: {
        entityType: "Page",
        entityId: page.id,
        version,
        snapshot: {
          title: translation.title,
          description: translation.description,
          sections: translation.sections,
          restoredFrom: revision.id,
        },
        authorId: user.id,
      },
    });
    return tx.pageTranslation.update({
      where: { id: translation.id },
      data: { title, description, sections },
    });
  }, REVISION_TRANSACTION_OPTIONS);
  await writeAuditLog({
    action: "UPDATE",
    entityType: "Page",
    entityId: page.id,
    userId: user.id,
    metadata: { operation: "RESTORE_REVISION", revisionId: revision.id, version },
  });
  const revalidation = await revalidatePublicWebsite({
    reason: "page-revision-restored",
    entityType: "Page",
    entityId: page.id,
  });
  return NextResponse.json({ translation: result, version, revalidation });
}
