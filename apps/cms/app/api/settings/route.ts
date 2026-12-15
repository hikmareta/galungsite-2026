import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { revalidatePublicWebsite } from "../../lib/revalidate-web";
export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "settings.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  return NextResponse.json({
    settings: await db.siteSetting.findMany({ orderBy: { key: "asc" } }),
  });
}
export async function PUT(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "settings.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.key !== "string" || body.key.length > 100 || body.value === undefined)
    return NextResponse.json({ error: "Pengaturan tidak valid." }, { status: 400 });
  const setting = await db.siteSetting.upsert({
    where: { key: body.key },
    update: { value: body.value },
    create: { key: body.key, value: body.value },
  });
  await writeAuditLog({
    action: "CONFIG_CHANGE",
    entityType: "SiteSetting",
    entityId: setting.id,
    userId: user.id,
  });
  const revalidation = await revalidatePublicWebsite({
    reason: "site-setting-updated",
    entityType: "SiteSetting",
    entityId: setting.id,
  });
  return NextResponse.json({ setting, revalidation });
}
