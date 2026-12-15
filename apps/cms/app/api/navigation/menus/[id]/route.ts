import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { revalidatePublicWebsite } from "../../../../lib/revalidate-web";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "navigation.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const { id } = await context.params;
  const menu = await db.menu.findUnique({ where: { id } });
  if (!menu) return NextResponse.json({ error: "Menu tidak ditemukan." }, { status: 404 });
  await db.menu.delete({ where: { id } });
  await writeAuditLog({ action: "DELETE", entityType: "Menu", entityId: id, userId: user.id });
  const revalidation = await revalidatePublicWebsite({
    reason: "navigation-deleted",
    entityType: "Menu",
    entityId: id,
  });
  return NextResponse.json({ ok: true, revalidation });
}
