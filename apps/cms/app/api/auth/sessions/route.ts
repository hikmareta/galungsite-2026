import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser } from "@galung/auth";
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  const sessions = await db.session.findMany({
    where: { userId: user.id, expiresAt: { gt: new Date() } },
    select: { id: true, createdAt: true, expiresAt: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ sessions });
}
export async function DELETE() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  const token = (await import("next/headers")).cookies;
  const current = (await token()).get("galung_session")?.value;
  if (current) {
    const { createHash } = await import("node:crypto");
    await db.session.deleteMany({
      where: {
        userId: user.id,
        NOT: { tokenHash: createHash("sha256").update(current).digest("hex") },
      },
    });
  }
  return NextResponse.json({ ok: true });
}
