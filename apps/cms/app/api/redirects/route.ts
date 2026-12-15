import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { isSafeContentUrl } from "@galung/types";
import { revalidatePublicWebsite } from "../../lib/revalidate-web";

const statusCodes = [301, 302, 307, 308] as const;
const normalizePath = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  try {
    const url = new URL(trimmed, "https://galung.id");
    if (url.origin !== "https://galung.id") return null;
    return `${url.pathname.replace(/\/+$/, "") || "/"}${url.search}${url.hash}`;
  } catch {
    return null;
  }
};

function validate(body: Record<string, unknown>) {
  const source = typeof body.source === "string" ? normalizePath(body.source) : null;
  const destination =
    typeof body.destination === "string" && isSafeContentUrl(body.destination.trim())
      ? body.destination.trim()
      : null;
  const statusCode = body.statusCode === undefined ? 301 : body.statusCode;
  const isActive = body.isActive === undefined ? true : body.isActive;
  if (
    !source ||
    !destination ||
    !statusCodes.includes(statusCode as (typeof statusCodes)[number]) ||
    typeof isActive !== "boolean"
  )
    return null;
  if (source === normalizePath(destination)) return null;
  return { source, destination, statusCode: statusCode as number, isActive };
}

export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "redirects.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  return NextResponse.json({
    redirects: await db.redirect.findMany({ orderBy: { source: "asc" } }),
  });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "redirects.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const data = body && typeof body === "object" && !Array.isArray(body) ? validate(body) : null;
  if (!data)
    return NextResponse.json(
      { error: "Source, destination, status, atau URL tidak valid." },
      { status: 400 },
    );
  try {
    const redirectRecord = await db.redirect.create({ data });
    await writeAuditLog({
      action: "CREATE",
      entityType: "Redirect",
      entityId: redirectRecord.id,
      userId: user.id,
      metadata: { source: redirectRecord.source },
    });
    const revalidation = await revalidatePublicWebsite({
      reason: "redirect-created",
      entityType: "Redirect",
      entityId: redirectRecord.id,
    });
    return NextResponse.json({ redirect: redirectRecord, revalidation }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json({ error: "Source redirect sudah digunakan." }, { status: 409 });
    throw error;
  }
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "redirects.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.id !== "string")
    return NextResponse.json({ error: "ID redirect wajib diisi." }, { status: 400 });
  const current = await db.redirect.findUnique({ where: { id: body.id } });
  if (!current) return NextResponse.json({ error: "Redirect tidak ditemukan." }, { status: 404 });
  const data = validate({
    source: body.source ?? current.source,
    destination: body.destination ?? current.destination,
    statusCode: body.statusCode ?? current.statusCode,
    isActive: body.isActive ?? current.isActive,
  });
  if (!data)
    return NextResponse.json(
      { error: "Source, destination, status, atau URL tidak valid." },
      { status: 400 },
    );
  try {
    const redirectRecord = await db.redirect.update({ where: { id: current.id }, data });
    await writeAuditLog({
      action: "UPDATE",
      entityType: "Redirect",
      entityId: current.id,
      userId: user.id,
      metadata: { source: redirectRecord.source },
    });
    const revalidation = await revalidatePublicWebsite({
      reason: "redirect-updated",
      entityType: "Redirect",
      entityId: current.id,
    });
    return NextResponse.json({ redirect: redirectRecord, revalidation });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json({ error: "Source redirect sudah digunakan." }, { status: 409 });
    throw error;
  }
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "redirects.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID redirect wajib diisi." }, { status: 400 });
  const current = await db.redirect.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: "Redirect tidak ditemukan." }, { status: 404 });
  await db.redirect.delete({ where: { id } });
  await writeAuditLog({
    action: "DELETE",
    entityType: "Redirect",
    entityId: id,
    userId: user.id,
  });
  const revalidation = await revalidatePublicWebsite({
    reason: "redirect-deleted",
    entityType: "Redirect",
    entityId: id,
  });
  return NextResponse.json({ ok: true, revalidation });
}
