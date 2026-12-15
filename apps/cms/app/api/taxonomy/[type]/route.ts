import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { revalidatePublicWebsite } from "../../../lib/revalidate-web";
type Type = "categories" | "tags";
function valid(type: string): type is Type {
  return type === "categories" || type === "tags";
}
export async function GET(_request: Request, context: { params: Promise<{ type: string }> }) {
  const user = await getSessionUser();
  const { type } = await context.params;
  if (!valid(type)) return NextResponse.json({ error: "Resource tidak valid." }, { status: 404 });
  if (!user || !hasPermission(user, "content.read"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const items =
    type === "categories"
      ? await db.category.findMany({ orderBy: { name: "asc" } })
      : await db.tag.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json({ items });
}
export async function POST(request: Request, context: { params: Promise<{ type: string }> }) {
  const user = await getSessionUser();
  const { type } = await context.params;
  if (!user || !hasPermission(user, "content.create") || !valid(type))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !["name", "slug", "description"].includes(key)) ||
    typeof body.name !== "string" ||
    typeof body.slug !== "string" ||
    !body.name.trim() ||
    body.name.trim().length > 120 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug.trim().toLowerCase()) ||
    body.slug.trim().length > 160 ||
    (body.description !== undefined &&
      body.description !== null &&
      typeof body.description !== "string") ||
    (typeof body.description === "string" && body.description.trim().length > 500)
  ) {
    return NextResponse.json({ error: "Nama dan slug wajib diisi." }, { status: 400 });
  }
  try {
    const data = {
      name: body.name.trim(),
      slug: body.slug.trim().toLowerCase(),
    };
    const item =
      type === "categories"
        ? await db.category.create({
            data: {
              ...data,
              description:
                typeof body.description === "string" ? body.description.trim() || null : null,
            },
          })
        : await db.tag.create({ data });
    await writeAuditLog({
      action: "CREATE",
      entityType: type === "categories" ? "Category" : "Tag",
      entityId: item.id,
      userId: user.id,
    });
    const revalidation = await revalidatePublicWebsite({
      reason: `${type}-created`,
      entityType: type === "categories" ? "Category" : "Tag",
      entityId: item.id,
    });
    return NextResponse.json({ item, revalidation }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json({ error: "Slug sudah digunakan." }, { status: 409 });
    throw error;
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ type: string }> }) {
  const user = await getSessionUser();
  const { type } = await context.params;
  if (!user || !hasPermission(user, "content.update") || !valid(type))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !["id", "name", "slug", "description"].includes(key)) ||
    typeof body.id !== "string" ||
    typeof body.name !== "string" ||
    typeof body.slug !== "string" ||
    !body.name.trim() ||
    body.name.trim().length > 120 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug.trim().toLowerCase()) ||
    body.slug.trim().length > 160 ||
    (body.description !== undefined &&
      body.description !== null &&
      typeof body.description !== "string") ||
    (typeof body.description === "string" && body.description.trim().length > 500)
  ) {
    return NextResponse.json({ error: "Data kategori atau tag tidak valid." }, { status: 400 });
  }
  try {
    const data = { name: body.name.trim().slice(0, 120), slug: body.slug.trim().toLowerCase() };
    const item =
      type === "categories"
        ? await db.category.update({
            where: { id: body.id },
            data: {
              ...data,
              ...(body.description !== undefined
                ? {
                    description:
                      typeof body.description === "string" ? body.description.trim() || null : null,
                  }
                : {}),
            },
          })
        : await db.tag.update({ where: { id: body.id }, data });
    await writeAuditLog({
      action: "UPDATE",
      entityType: type === "categories" ? "Category" : "Tag",
      entityId: item.id,
      userId: user.id,
    });
    const revalidation = await revalidatePublicWebsite({
      reason: `${type}-updated`,
      entityType: type === "categories" ? "Category" : "Tag",
      entityId: item.id,
    });
    return NextResponse.json({ item, revalidation });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json({ error: "Slug sudah digunakan." }, { status: 409 });
    if ((error as { code?: string })?.code === "P2025")
      return NextResponse.json({ error: "Data tidak ditemukan." }, { status: 404 });
    throw error;
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ type: string }> }) {
  const user = await getSessionUser();
  const { type } = await context.params;
  if (!user || !hasPermission(user, "content.delete") || !valid(type))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID wajib diisi." }, { status: 400 });
  try {
    if (type === "categories") {
      const category = await db.category.findUnique({
        where: { id },
        include: { _count: { select: { posts: true } } },
      });
      if (!category)
        return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 404 });
      if (category._count.posts)
        return NextResponse.json(
          { error: "Kategori masih digunakan artikel. Lepaskan relasi artikel sebelum menghapus." },
          { status: 409 },
        );
      await db.category.delete({ where: { id } });
    } else {
      const tag = await db.tag.findUnique({
        where: { id },
        include: { _count: { select: { posts: true } } },
      });
      if (!tag) return NextResponse.json({ error: "Tag tidak ditemukan." }, { status: 404 });
      if (tag._count.posts)
        return NextResponse.json(
          { error: "Tag masih digunakan artikel. Lepaskan relasi artikel sebelum menghapus." },
          { status: 409 },
        );
      await db.tag.delete({ where: { id } });
    }
    await writeAuditLog({
      action: "DELETE",
      entityType: type === "categories" ? "Category" : "Tag",
      entityId: id,
      userId: user.id,
    });
    const revalidation = await revalidatePublicWebsite({
      reason: `${type}-deleted`,
      entityType: type === "categories" ? "Category" : "Tag",
      entityId: id,
    });
    return NextResponse.json({ ok: true, revalidation });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2025")
      return NextResponse.json({ error: "Data tidak ditemukan." }, { status: 404 });
    throw error;
  }
}
