import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
function slug(value: string) { return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
export async function GET() { const user = await getSessionUser(); if (!user || !hasPermission(user, "content.read")) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 }); return NextResponse.json({ pages: await db.page.findMany({ orderBy: { updatedAt: "desc" }, include: { translations: true } }) }); }
export async function POST(request: Request) {
  const user = await getSessionUser(); if (!user || !hasPermission(user, "content.create")) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null); if (!body || typeof body.key !== "string" || typeof body.title !== "string") return NextResponse.json({ error: "Key dan judul wajib diisi." }, { status: 400 });
  const page = await db.page.create({ data: { key: body.key.trim(), translations: { create: { locale: "id", title: body.title.trim(), slug: slug(body.slug || body.title), description: typeof body.description === "string" ? body.description : null, sections: Array.isArray(body.sections) ? body.sections : [] } } }, include: { translations: true } });
  await writeAuditLog({ action: "CREATE", entityType: "Page", entityId: page.id, userId: user.id });
  return NextResponse.json({ page }, { status: 201 });
}
