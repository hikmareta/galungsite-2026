import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "roles.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const [roles, permissions] = await Promise.all([
    db.role.findMany({
      include: { permissions: { include: { permission: true } } },
      orderBy: { name: "asc" },
    }),
    db.permission.findMany({ orderBy: { key: "asc" } }),
  ]);
  return NextResponse.json({ roles, permissions });
}
export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "roles.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.roleId !== "string" || !Array.isArray(body.permissionIds))
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  const ids = body.permissionIds.filter((id: unknown): id is string => typeof id === "string");
  const role = await db.role.findUnique({ where: { id: body.roleId } });
  const permissions = await db.permission.findMany({ where: { id: { in: ids } } });
  if (!role || permissions.length !== ids.length)
    return NextResponse.json({ error: "Role atau permission tidak valid." }, { status: 400 });
  await db.$transaction([
    db.rolePermission.deleteMany({ where: { roleId: role.id } }),
    db.rolePermission.createMany({
      data: permissions.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
    }),
  ]);
  await writeAuditLog({
    action: "CONFIG_CHANGE",
    entityType: "Role",
    entityId: role.id,
    userId: user.id,
    metadata: { operation: "UPDATE_PERMISSIONS" },
  });
  return NextResponse.json({ ok: true });
}
