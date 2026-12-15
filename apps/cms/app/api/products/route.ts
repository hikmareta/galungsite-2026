import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { revalidatePublicWebsite } from "../../lib/revalidate-web";

const locales = ["id", "en"] as const;
const statuses = ["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"] as const;
const include = {
  translations: { orderBy: { locale: "asc" as const } },
  featuredImage: { select: { id: true, url: true, altText: true, filename: true } },
  releases: { orderBy: [{ platform: "asc" as const }, { releasedAt: "desc" as const }] },
};
const isText = (value: unknown, max: number) =>
  typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;
const validList = (value: unknown) =>
  Array.isArray(value) &&
  value.length <= 24 &&
  value.every((item) => typeof item === "string" && item.trim().length > 0 && item.length <= 300);
const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

async function validImage(id: unknown) {
  if (id === null || id === "") return true;
  if (typeof id !== "string") return false;
  return Boolean(
    await db.media.findFirst({
      where: {
        id,
        deletedAt: null,
        mimeType: { startsWith: "image/" },
        bucket: process.env.SUPABASE_PUBLIC_MEDIA_BUCKET ?? "public-media",
      },
      select: { id: true },
    }),
  );
}

function validTranslations(value: unknown): value is Array<Record<string, unknown>> {
  if (!Array.isArray(value) || !value.length || value.length > 2) return false;
  const seen = new Set<string>();
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    const translation = item as Record<string, unknown>;
    if (
      !locales.includes(translation.locale as (typeof locales)[number]) ||
      seen.has(String(translation.locale))
    )
      return false;
    if (!isText(translation.title, 200) || !isText(translation.slug, 160)) return false;
    if (!slugify(translation.slug as string)) return false;
    for (const key of ["tagline", "description", "seoTitle", "seoDescription"]) {
      const max = key === "seoDescription" ? 320 : key === "description" ? 10_000 : 500;
      if (
        translation[key] !== undefined &&
        translation[key] !== null &&
        typeof translation[key] !== "string"
      )
        return false;
      if (typeof translation[key] === "string" && (translation[key] as string).length > max)
        return false;
    }
    if (
      translation.isPublished !== undefined &&
      typeof translation.isPublished !== "boolean"
    )
      return false;
    if (
      !validList(translation.features) ||
      !validList(translation.howItWorks) ||
      !validList(translation.useCases)
    )
      return false;
    if (
      translation.locale === "id" &&
      (!(translation.features as string[]).length ||
        !(translation.howItWorks as string[]).length ||
        !(translation.useCases as string[]).length)
    )
      return false;
    seen.add(String(translation.locale));
  }
  return true;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.read"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const products = await db.product.findMany({ orderBy: { updatedAt: "desc" }, include });
  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.create"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const allowed = new Set(["key", "status", "featuredImageId", "translations"]);
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !allowed.has(key))
  ) {
    return NextResponse.json({ error: "Data produk tidak valid." }, { status: 400 });
  }
  if (
    !isText(body.key, 100) ||
    !/^[a-z0-9][a-z0-9._-]{0,99}$/i.test(body.key.trim()) ||
    !validTranslations(body.translations) ||
    !statuses.includes(body.status ?? "DRAFT")
  ) {
    return NextResponse.json(
      { error: "Key, status, atau terjemahan produk tidak valid." },
      { status: 400 },
    );
  }
  const status = (body.status ?? "DRAFT") as (typeof statuses)[number];
  if (status === "PUBLISHED" && !hasPermission(user, "content.publish"))
    return NextResponse.json({ error: "Tidak memiliki izin publikasi." }, { status: 403 });
  if (!(await validImage(body.featuredImageId)))
    return NextResponse.json(
      { error: "Gambar produk harus berupa media gambar publik." },
      { status: 400 },
    );
  try {
    const product = await db.product.create({
      data: {
        key: body.key.trim().toLowerCase(),
        status,
        featuredImageId: typeof body.featuredImageId === "string" ? body.featuredImageId : null,
        translations: {
          create: body.translations.map((translation: Record<string, unknown>) => ({
            locale: translation.locale,
            title: (translation.title as string).trim(),
            slug: slugify(translation.slug as string),
            tagline:
              typeof translation.tagline === "string" ? translation.tagline.trim() || null : null,
            description:
              typeof translation.description === "string"
                ? translation.description.trim() || null
                : null,
            features: translation.features,
            howItWorks: translation.howItWorks,
            useCases: translation.useCases,
            seoTitle:
              typeof translation.seoTitle === "string" ? translation.seoTitle.trim() || null : null,
            seoDescription:
              typeof translation.seoDescription === "string"
                ? translation.seoDescription.trim() || null
                : null,
            isPublished: status === "PUBLISHED" && translation.isPublished !== false,
          })),
        },
      },
      include,
    });
    await writeAuditLog({
      action: status === "PUBLISHED" ? "PUBLISH" : "CREATE",
      entityType: "Product",
      entityId: product.id,
      userId: user.id,
    });
    const revalidation = await revalidatePublicWebsite({
      reason: status === "PUBLISHED" ? "product-published" : "product-created",
      entityType: "Product",
      entityId: product.id,
    });
    return NextResponse.json({ product, revalidation }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json({ error: "Key atau slug produk sudah digunakan." }, { status: 409 });
    throw error;
  }
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.update"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string")
    return NextResponse.json({ error: "ID produk wajib diisi." }, { status: 400 });
  const allowed = new Set(["id", "key", "status", "featuredImageId", "translations"]);
  if (Object.keys(body).some((key) => !allowed.has(key)))
    return NextResponse.json({ error: "Payload produk tidak valid." }, { status: 400 });
  const current = await db.product.findUnique({
    where: { id: body.id },
    select: { id: true, status: true },
  });
  if (!current) return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  if (
    body.key !== undefined &&
    (!isText(body.key, 100) || !/^[a-z0-9][a-z0-9._-]{0,99}$/i.test(body.key.trim()))
  )
    return NextResponse.json({ error: "Key produk tidak valid." }, { status: 400 });
  if (body.status !== undefined && !statuses.includes(body.status))
    return NextResponse.json({ error: "Status produk tidak valid." }, { status: 400 });
  if (
    body.status !== undefined &&
    body.status !== current.status &&
    !hasPermission(user, "content.publish")
  )
    return NextResponse.json({ error: "Tidak memiliki izin publikasi." }, { status: 403 });
  if (body.translations !== undefined && !validTranslations(body.translations))
    return NextResponse.json({ error: "Terjemahan produk tidak valid." }, { status: 400 });
  if (
    body.translations?.some(
      (translation: Record<string, unknown>) => translation.isPublished !== undefined,
    ) &&
    !hasPermission(user, "content.publish")
  )
    return NextResponse.json({ error: "Tidak memiliki izin publikasi." }, { status: 403 });
  if (body.featuredImageId !== undefined && !(await validImage(body.featuredImageId)))
    return NextResponse.json(
      { error: "Gambar produk harus berupa media gambar publik." },
      { status: 400 },
    );
  try {
    const product = await db.$transaction(
      async (tx) => {
        if (body.translations) {
          for (const translation of body.translations as Array<Record<string, unknown>>) {
            const locale = translation.locale as (typeof locales)[number];
            await tx.productTranslation.upsert({
              where: { productId_locale: { productId: body.id, locale } },
              create: {
                productId: body.id,
                locale,
                title: (translation.title as string).trim(),
                slug: slugify(translation.slug as string),
                tagline:
                  typeof translation.tagline === "string"
                    ? translation.tagline.trim() || null
                    : null,
                description:
                  typeof translation.description === "string"
                    ? translation.description.trim() || null
                    : null,
                features: translation.features as object,
                howItWorks: translation.howItWorks as object,
                useCases: translation.useCases as object,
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
                tagline:
                  typeof translation.tagline === "string"
                    ? translation.tagline.trim() || null
                    : null,
                description:
                  typeof translation.description === "string"
                    ? translation.description.trim() || null
                    : null,
                features: translation.features as object,
                howItWorks: translation.howItWorks as object,
                useCases: translation.useCases as object,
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
        if (body.status !== undefined) {
          await tx.productTranslation.updateMany({
            where: { productId: body.id },
            data: { isPublished: body.status === "PUBLISHED" },
          });
        }
        return tx.product.update({
          where: { id: body.id },
          data: {
            ...(body.key !== undefined ? { key: body.key.trim().toLowerCase() } : {}),
            ...(body.status !== undefined ? { status: body.status } : {}),
            ...(body.featuredImageId !== undefined
              ? { featuredImageId: body.featuredImageId || null }
              : {}),
          },
          include,
        });
      },
      { maxWait: 10_000, timeout: 30_000 },
    );
    await writeAuditLog({
      action: body.status === "PUBLISHED" && current.status !== "PUBLISHED" ? "PUBLISH" : "UPDATE",
      entityType: "Product",
      entityId: product.id,
      userId: user.id,
    });
    const revalidation = await revalidatePublicWebsite({
      reason: body.status === "PUBLISHED" ? "product-published" : "product-updated",
      entityType: "Product",
      entityId: product.id,
    });
    return NextResponse.json({ product, revalidation });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json({ error: "Key atau slug produk sudah digunakan." }, { status: 409 });
    throw error;
  }
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.delete"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID produk wajib diisi." }, { status: 400 });
  if (!(await db.product.findUnique({ where: { id }, select: { id: true } })))
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  await db.product.delete({ where: { id } });
  await writeAuditLog({ action: "DELETE", entityType: "Product", entityId: id, userId: user.id });
  const revalidation = await revalidatePublicWebsite({
    reason: "product-deleted",
    entityType: "Product",
    entityId: id,
  });
  return NextResponse.json({ ok: true, revalidation });
}
