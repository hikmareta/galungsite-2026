import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
export async function GET(request: Request) { const user = await getSessionUser(); if (!user || !hasPermission(user, "content.read")) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 }); const url = new URL(request.url); const entityType = url.searchParams.get("entityType"); const entityId = url.searchParams.get("entityId"); if (!entityType || !entityId) return NextResponse.json({ error: "Entity wajib diisi." }, { status: 400 }); return NextResponse.json({ revisions: await db.contentRevision.findMany({ where: { entityType, entityId }, orderBy: { version: "desc" }, include: { author: { select: { name: true } } } }) }); }
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "content.update")) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || body.entityType !== "Page" || typeof body.entityId !== "string" || typeof body.revisionId !== "string") return NextResponse.json({ error: "Revision tidak valid." }, { status: 400 });
  const revision = await db.contentRevision.findUnique({ where: { id: body.revisionId } });
  if (!revision || revision.entityType !== body.entityType || revision.entityId !== body.entityId || !revision.snapshot || typeof revision.snapshot !== "object") return NextResponse.json({ error: "Revision tidak ditemukan." }, { status: 404 });
  const page = await db.page.findUnique({ where: { id: body.entityId }, include: { translations: true } });
  const translation = page?.translations[0];
  const snapshot = revision.snapshot as { title?: unknown; description?: unknown; sections?: unknown };
  if (!translation || !Array.isArray(snapshot.sections) || typeof snapshot.title !== "string") return NextResponse.json({ error: "Snapshot tidak valid." }, { status: 422 });
  const title = snapshot.title;
  const description = typeof snapshot.description === "string" ? snapshot.description : null;
  const sections = snapshot.sections;
  const version = await db.contentRevision.count({ where: { entityType: "Page", entityId: page.id } }) + 1;
  const result = await db.$transaction(async (tx) => {
    await tx.contentRevision.create({ data: { entityType: "Page", entityId: page.id, version, snapshot: { title: translation.title, description: translation.description, sections: translation.sections, restoredFrom: revision.id }, authorId: user.id } });
    return tx.pageTranslation.update({ where: { id: translation.id }, data: { title, description, sections } });
  });
  await writeAuditLog({ action: "UPDATE", entityType: "Page", entityId: page.id, userId: user.id, metadata: { operation: "RESTORE_REVISION", revisionId: revision.id, version } });
  return NextResponse.json({ translation: result, version });
}
