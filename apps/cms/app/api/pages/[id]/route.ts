import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser(); const { id } = await context.params; if (!user || !hasPermission(user, "content.update")) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null); const page = await db.page.findUnique({ where: { id }, include: { translations: true } }); if (!page || !body) return NextResponse.json({ error: "Halaman tidak ditemukan." }, { status: 404 });
  const current = page.translations[0]; if (!current) return NextResponse.json({ error: "Terjemahan tidak ditemukan." }, { status: 422 });
  const next = { title: typeof body.title === "string" ? body.title : current.title, description: typeof body.description === "string" ? body.description : current.description, sections: Array.isArray(body.sections) ? body.sections : current.sections };
  const version = await db.contentRevision.count({ where: { entityType: "Page", entityId: id } }) + 1;
  const updated = await db.$transaction(async (tx) => { await tx.contentRevision.create({ data: { entityType: "Page", entityId: id, version, snapshot: { ...next, locale: current.locale }, authorId: user.id } }); return tx.pageTranslation.update({ where: { id: current.id }, data: next }); });
  await writeAuditLog({ action: "UPDATE", entityType: "Page", entityId: id, userId: user.id, metadata: { version } });
  return NextResponse.json({ translation: updated, version });
}
