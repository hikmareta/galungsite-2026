import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { navigationLinksResolve } from "../validation";
import { revalidatePublicWebsite } from "../../../lib/revalidate-web";

type Context = { params: Promise<{ id: string }> };

async function parentIsValid(
  item: { id: string; menuId: string; locale: "id" | "en" },
  parentId: string | null,
) {
  if (!parentId) return true;
  const visited = new Set<string>([item.id]);
  let currentId: string | null = parentId;
  while (currentId) {
    if (visited.has(currentId)) return false;
    visited.add(currentId);
    const parent: {
      id: string;
      menuId: string;
      locale: "id" | "en";
      parentId: string | null;
    } | null = await db.menuItem.findUnique({
      where: { id: currentId },
      select: { id: true, menuId: true, locale: true, parentId: true },
    });
    if (!parent || parent.menuId !== item.menuId || parent.locale !== item.locale) return false;
    currentId = parent.parentId;
  }
  return true;
}

export async function PATCH(request: Request, context: Context) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "navigation.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body))
    return NextResponse.json({ error: "Item menu tidak valid." }, { status: 400 });
  if (Object.keys(body).some((key) => !["parentId", "label", "href", "sortOrder"].includes(key))) {
    return NextResponse.json(
      { error: "Payload berisi field yang tidak dikenal." },
      { status: 400 },
    );
  }
  if (!Object.keys(body).length)
    return NextResponse.json({ error: "Tidak ada perubahan untuk disimpan." }, { status: 400 });
  if (body.parentId !== undefined && body.parentId !== null && typeof body.parentId !== "string") {
    return NextResponse.json({ error: "Parent tidak valid." }, { status: 400 });
  }
  if (
    body.label !== undefined &&
    (typeof body.label !== "string" || !body.label.trim() || body.label.trim().length > 160)
  ) {
    return NextResponse.json(
      { error: "Label menu wajib diisi dan maksimal 160 karakter." },
      { status: 400 },
    );
  }
  if (
    body.href !== undefined &&
    (typeof body.href !== "string" || body.href.trim().length > 2048)
  ) {
    return NextResponse.json({ error: "Tautan menu tidak valid." }, { status: 400 });
  }
  if (
    body.sortOrder !== undefined &&
    (!Number.isInteger(body.sortOrder) || body.sortOrder < 0 || body.sortOrder > 10000)
  ) {
    return NextResponse.json({ error: "Urutan menu tidak valid." }, { status: 400 });
  }

  const item = await db.menuItem.findUnique({ where: { id } });
  if (!item) return NextResponse.json({ error: "Item tidak ditemukan." }, { status: 404 });
  const parentId = body.parentId === undefined ? item.parentId : body.parentId;
  if (!(await parentIsValid(item, parentId))) {
    return NextResponse.json(
      { error: "Parent harus berada pada menu/bahasa yang sama dan tidak boleh membentuk siklus." },
      { status: 400 },
    );
  }
  const href = typeof body.href === "string" ? body.href.trim() : item.href;
  if (!(await navigationLinksResolve([{ href }]))) {
    return NextResponse.json(
      { error: "Tautan tidak aman atau tidak mengarah ke tujuan yang dipublikasikan." },
      { status: 400 },
    );
  }

  const updated = await db.menuItem.update({
    where: { id },
    data: {
      ...(typeof body.label === "string" ? { label: body.label.trim() } : {}),
      href,
      ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      ...(body.parentId !== undefined ? { parentId } : {}),
    },
  });
  await writeAuditLog({ action: "UPDATE", entityType: "MenuItem", entityId: id, userId: user.id });
  const revalidation = await revalidatePublicWebsite({
    reason: "navigation-item-updated",
    entityType: "MenuItem",
    entityId: id,
  });
  return NextResponse.json({ item: updated, revalidation });
}

export async function DELETE(_request: Request, context: Context) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "navigation.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const { id } = await context.params;
  const item = await db.menuItem.findUnique({ where: { id } });
  if (!item) return NextResponse.json({ error: "Item tidak ditemukan." }, { status: 404 });
  await db.menuItem.delete({ where: { id } });
  await writeAuditLog({ action: "DELETE", entityType: "MenuItem", entityId: id, userId: user.id });
  const revalidation = await revalidatePublicWebsite({
    reason: "navigation-item-deleted",
    entityType: "MenuItem",
    entityId: id,
  });
  return NextResponse.json({ ok: true, revalidation });
}
