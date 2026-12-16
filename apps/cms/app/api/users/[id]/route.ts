import { NextResponse } from "next/server";
import { db } from "@galung/database";
import {
  getSessionUser,
  hasPermission,
  hashPassword,
  revokeUserSessions,
  writeAuditLog,
} from "@galung/auth";
async function actor() {
  return getSessionUser();
}
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const current = await actor();
  const { id } = await context.params;
  if (!current) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  if (!hasPermission(current, "users.manage"))
    return NextResponse.json({ error: "Tidak memiliki izin mengelola pengguna." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object")
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  if (id === current.id && body.isActive === false)
    return NextResponse.json(
      { error: "Anda tidak dapat menonaktifkan akun sendiri." },
      { status: 400 },
    );
  const target = await db.user.findUnique({
    where: { id },
    include: { roles: { include: { role: true } } },
  });
  if (!target) return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  const roleIds = Array.isArray(body.roleIds)
    ? body.roleIds.filter((value: unknown): value is string => typeof value === "string")
    : undefined;
  const roles = roleIds ? await db.role.findMany({ where: { id: { in: roleIds } } }) : [];
  if (roleIds && roles.length !== roleIds.length)
    return NextResponse.json({ error: "Role tidak valid." }, { status: 400 });
  if (roles.some((role) => role.name === "ADMIN") && !current.roles.includes("ADMIN"))
    return NextResponse.json({ error: "Tidak dapat memberikan role Admin." }, { status: 403 });
  if (
    body.password !== undefined &&
    (typeof body.password !== "string" || body.password.length < 12)
  )
    return NextResponse.json({ error: "Password minimal 12 karakter." }, { status: 400 });
  const user = await db.$transaction(async (tx) => {
    if (roleIds) await tx.userRole.deleteMany({ where: { userId: id } });
    return tx.user.update({
      where: { id },
      data: {
        ...(typeof body.name === "string" ? { name: body.name.trim() } : {}),
        ...(typeof body.email === "string" ? { email: body.email.toLowerCase().trim() } : {}),
        ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
        ...(body.password ? { passwordHash: await hashPassword(body.password) } : {}),
        ...(roleIds ? { roles: { create: roles.map((role) => ({ roleId: role.id })) } } : {}),
      },
      select: { id: true, name: true, email: true, isActive: true },
    });
  });
  const operation =
    typeof body.isActive === "boolean" ? (body.isActive ? "ACTIVATE" : "DEACTIVATE") : "UPDATE";
  if (roleIds || typeof body.isActive === "boolean" || body.password) await revokeUserSessions(id);
  await writeAuditLog({
    action: "USER_CHANGE",
    entityType: "User",
    entityId: id,
    userId: current.id,
    metadata: { operation },
  });
  return NextResponse.json({ user });
}
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const current = await actor();
  const { id } = await context.params;
  if (!current) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  if (!hasPermission(current, "users.manage"))
    return NextResponse.json({ error: "Tidak memiliki izin mengelola pengguna." }, { status: 403 });
  if (id === current.id)
    return NextResponse.json(
      { error: "Anda tidak dapat menghapus akun sendiri." },
      { status: 400 },
    );
  const target = await db.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  await db.user.update({ where: { id }, data: { isActive: false } });
  await writeAuditLog({
    action: "USER_CHANGE",
    entityType: "User",
    entityId: id,
    userId: current.id,
    metadata: { operation: "DEACTIVATE" },
  });
  return NextResponse.json({ ok: true, isActive: false });
}
