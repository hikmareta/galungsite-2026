import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser(); const { id } = await context.params;
  if (!user || !hasPermission(user, "navigation.manage")) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || (body.parentId !== null && body.parentId !== undefined && typeof body.parentId !== "string")) return NextResponse.json({ error: "Parent tidak valid." }, { status: 400 });
  const item = await db.menuItem.findUnique({ where: { id } }); if (!item) return NextResponse.json({ error: "Item tidak ditemukan." }, { status: 404 });
  if (body.parentId === id) return NextResponse.json({ error: "Item tidak dapat menjadi parent dirinya sendiri." }, { status: 400 });
  if (typeof body.parentId === "string") {
    const parent = await db.menuItem.findUnique({ where: { id: body.parentId } });
    if (!parent || parent.menuId !== item.menuId) return NextResponse.json({ error: "Parent harus berada pada menu yang sama." }, { status: 400 });
  }
  const updated = await db.menuItem.update({ where: { id }, data: { ...(typeof body.label === "string" ? { label: body.label.trim() } : {}), ...(typeof body.href === "string" ? { href: body.href.trim() } : {}), ...(typeof body.sortOrder === "number" ? { sortOrder: Math.max(0, Math.floor(body.sortOrder)) } : {}), ...(body.parentId !== undefined ? { parentId: body.parentId } : {}) } });
  await writeAuditLog({ action: "UPDATE", entityType: "MenuItem", entityId: id, userId: user.id });
  return NextResponse.json({ item: updated });
}
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser(); const { id } = await context.params;
  if (!user || !hasPermission(user, "navigation.manage")) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const item = await db.menuItem.findUnique({ where: { id } }); if (!item) return NextResponse.json({ error: "Item tidak ditemukan." }, { status: 404 });
  await db.menuItem.delete({ where: { id } }); await writeAuditLog({ action: "DELETE", entityType: "MenuItem", entityId: id, userId: user.id });
  return NextResponse.json({ ok: true });
}
