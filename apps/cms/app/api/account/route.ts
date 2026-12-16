import { NextResponse } from "next/server";
import { db } from "@galung/database";
import {
  destroySession,
  getSessionUser,
  hashPassword,
  revokeUserSessions,
  verifyPassword,
  writeAuditLog,
} from "@galung/auth";
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  return NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email, roles: user.roles },
  });
}
export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.name !== "string" ||
    body.name.trim().length < 2 ||
    body.name.trim().length > 120
  )
    return NextResponse.json(
      { error: "Nama harus terdiri dari 2 sampai 120 karakter." },
      { status: 400 },
    );
  const changingPassword = body.newPassword !== undefined && body.newPassword !== "";
  if (
    changingPassword &&
    (typeof body.currentPassword !== "string" ||
      typeof body.newPassword !== "string" ||
      body.newPassword.length < 12 ||
      body.newPassword.length > 256)
  )
    return NextResponse.json(
      { error: "Password saat ini wajib dan password baru harus 12 sampai 256 karakter." },
      { status: 400 },
    );
  const record = await db.user.findUnique({ where: { id: user.id } });
  if (!record) return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
  if (changingPassword && !(await verifyPassword(record.passwordHash, body.currentPassword)))
    return NextResponse.json({ error: "Password saat ini salah." }, { status: 400 });
  const updated = await db.user.update({
    where: { id: user.id },
    data: {
      name: body.name.trim(),
      ...(changingPassword ? { passwordHash: await hashPassword(body.newPassword) } : {}),
    },
    select: { id: true, name: true, email: true },
  });
  if (changingPassword) {
    await revokeUserSessions(user.id);
    await destroySession();
  }
  await writeAuditLog({
    action: "USER_CHANGE",
    entityType: "User",
    entityId: user.id,
    userId: user.id,
    metadata: { operation: changingPassword ? "UPDATE_PROFILE_AND_PASSWORD" : "UPDATE_PROFILE" },
  });
  return NextResponse.json({ user: updated });
}
