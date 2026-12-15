import { NextResponse } from "next/server";
import { db } from "@galung/database";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  createSession,
  recordLoginFailure,
  verifyPassword,
  writeAuditLog,
} from "@galung/auth";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  try {
    const body = await request.json().catch(() => null);
    if (
      !body ||
      typeof body.email !== "string" ||
      typeof body.password !== "string" ||
      body.email.length > 254 ||
      body.password.length > 1024
    ) {
      return NextResponse.json({ error: "Email dan password wajib diisi." }, { status: 400 });
    }
    const email = body.email.toLowerCase().trim();
    const limit = await checkLoginRateLimit(`${ip}:${email}`);
    if (!limit.allowed)
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Coba lagi nanti." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter ?? 900) } },
      );
    const user = await db.user.findUnique({ where: { email } });
    if (!user || !user.isActive || !(await verifyPassword(user.passwordHash, body.password))) {
      await recordLoginFailure(`${ip}:${email}`);
      return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
    }
    await clearLoginRateLimit(`${ip}:${email}`);
    await createSession(user.id);
    await writeAuditLog({
      action: "LOGIN",
      entityType: "User",
      entityId: user.id,
      userId: user.id,
      ipAddress: ip,
      userAgent: request.headers.get("user-agent") ?? undefined,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("CMS login failed", error);
    return NextResponse.json({ error: "Layanan login sedang tidak tersedia." }, { status: 503 });
  }
}
