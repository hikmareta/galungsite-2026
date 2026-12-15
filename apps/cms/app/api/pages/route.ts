import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { validatePageSections, type PageSection } from "@galung/types";
import type { Prisma } from "@galung/database";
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

export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.read"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const pages = await db.page.findMany({
    orderBy: { updatedAt: "desc" },
    include: { translations: true },
  });
  return NextResponse.json({ pages });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.create"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    typeof body.key !== "string" ||
    !body.key.trim() ||
    typeof body.title !== "string" ||
    !body.title.trim()
  ) {
    return NextResponse.json({ error: "Key dan judul wajib diisi." }, { status: 400 });
  }
  if (body.locale !== undefined && !isLocale(body.locale))
    return NextResponse.json({ error: "Bahasa halaman tidak valid." }, { status: 400 });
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
  if (body.isPublished !== undefined && typeof body.isPublished !== "boolean")
    return NextResponse.json({ error: "Status publikasi bahasa tidak valid." }, { status: 400 });
  if (body.isPublished === true && !hasPermission(user, "content.publish"))
    return NextResponse.json({ error: "Tidak memiliki izin publikasi." }, { status: 403 });
  const locale = isLocale(body.locale) ? body.locale : "id";
  const slug = slugify(typeof body.slug === "string" && body.slug.trim() ? body.slug : body.title);
  if (!slug) return NextResponse.json({ error: "Slug tidak valid." }, { status: 400 });
  const sections =
    body.sections === undefined
      ? { success: true as const, data: [] as PageSection[] }
      : validatePageSections(body.sections);
  if (!sections.success) return NextResponse.json({ error: sections.error }, { status: 400 });
  try {
    const page = await db.page.create({
      data: {
        key: body.key.trim(),
        translations: {
          create: {
            locale,
            title: body.title.trim(),
            slug,
             description:
               typeof body.description === "string" ? body.description.trim() || null : null,
             seoTitle: typeof body.seoTitle === "string" ? body.seoTitle.trim() || null : null,
             seoDescription:
               typeof body.seoDescription === "string"
                 ? body.seoDescription.trim() || null
                 : null,
            isPublished: body.isPublished === true,
            sections: sections.data as Prisma.InputJsonValue,
          },
        },
      },
      include: { translations: true },
    });
    await writeAuditLog({
      action: "CREATE",
      entityType: "Page",
      entityId: page.id,
      userId: user.id,
      metadata: { locale },
    });
    const revalidation = await revalidatePublicWebsite({
      reason: "page-created",
      entityType: "Page",
      entityId: page.id,
    });
    return NextResponse.json({ page, revalidation }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json({ error: "Key atau slug sudah digunakan." }, { status: 409 });
    throw error;
  }
}
