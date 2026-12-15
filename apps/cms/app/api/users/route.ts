import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, hashPassword, writeAuditLog } from "@galung/auth";

async function admin() {
  const user = await getSessionUser();
  return user;
}
function validPassword(password: unknown) {
  return typeof password === "string" && password.length >= 12 && password.length <= 256;
}
export async function GET() {
  const actor = await admin();
  if (!actor) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  if (!hasPermission(actor, "users.manage"))
    return NextResponse.json({ error: "Tidak memiliki izin mengelola pengguna." }, { status: 403 });
  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
    },
  });
  return NextResponse.json({
    users: users.map(({ roles, ...user }) => ({
      ...user,
      roles: roles.map(({ role }) => ({
        id: role.id,
        name: role.name,
        permissions: role.permissions.map(({ permission }) => permission.key),
      })),
    })),
  });
}
export async function POST(request: Request) {
  const actor = await admin();
  if (!actor) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  if (!hasPermission(actor, "users.manage"))
    return NextResponse.json({ error: "Tidak memiliki izin mengelola pengguna." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.name !== "string" ||
    body.name.trim().length < 2 ||
    typeof body.email !== "string" ||
    !validPassword(body.password) ||
    !Array.isArray(body.roleIds) ||
    body.roleIds.length === 0
  )
    return NextResponse.json(
      { error: "Nama, email, password minimal 12 karakter, dan role wajib diisi." },
      { status: 400 },
    );
  const email = body.email.toLowerCase().trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return NextResponse.json({ error: "Format email tidak valid." }, { status: 400 });
  const roles = await db.role.findMany({
    where: {
      id: { in: body.roleIds.filter((id: unknown): id is string => typeof id === "string") },
    },
  });
  if (roles.length !== body.roleIds.length)
    return NextResponse.json({ error: "Role tidak valid." }, { status: 400 });
  if (roles.some((role) => role.name === "ADMIN") && !actor.roles.includes("ADMIN"))
    return NextResponse.json({ error: "Tidak dapat memberikan role Admin." }, { status: 403 });
  try {
    const user = await db.user.create({
      data: {
        name: body.name.trim(),
        email,
        passwordHash: await hashPassword(body.password),
        roles: { create: roles.map((role) => ({ roleId: role.id })) },
      },
      select: { id: true, name: true, email: true },
    });
    await writeAuditLog({
      action: "USER_CHANGE",
      entityType: "User",
      entityId: user.id,
      userId: actor.id,
      metadata: { operation: "CREATE" },
    });
    return NextResponse.json({ user }, { status: 201 });
  } catch (error: unknown) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002")
      return NextResponse.json({ error: "Email sudah digunakan." }, { status: 409 });
    throw error;
  }
}
