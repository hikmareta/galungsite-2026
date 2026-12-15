import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "media.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const folders = await db.mediaFolder.findMany({
    orderBy: [{ parentId: "asc" }, { name: "asc" }],
    include: { _count: { select: { media: { where: { deletedAt: null } } } } },
  });
  return NextResponse.json({ folders });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "media.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.name !== "string" ||
    !body.name.trim() ||
    body.name.trim().length > 80 ||
    (body.parentId !== undefined && body.parentId !== null && typeof body.parentId !== "string")
  ) {
    return NextResponse.json(
      { error: "Nama folder atau folder induk tidak valid." },
      { status: 400 },
    );
  }
  if (
    body.parentId &&
    !(await db.mediaFolder.findUnique({ where: { id: body.parentId }, select: { id: true } }))
  )
    return NextResponse.json({ error: "Folder induk tidak ditemukan." }, { status: 400 });
  try {
    const folder = await db.mediaFolder.create({
      data: { name: body.name.trim(), parentId: body.parentId ?? null },
    });
    await writeAuditLog({
      action: "CREATE",
      entityType: "MediaFolder",
      entityId: folder.id,
      userId: user.id,
    });
    return NextResponse.json({ folder }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json(
        { error: "Nama folder sudah digunakan pada lokasi tersebut." },
        { status: 409 },
      );
    throw error;
  }
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "media.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.id !== "string" ||
    typeof body.name !== "string" ||
    !body.name.trim() ||
    body.name.trim().length > 80
  )
    return NextResponse.json({ error: "Data folder tidak valid." }, { status: 400 });
  try {
    const folder = await db.mediaFolder.update({
      where: { id: body.id },
      data: { name: body.name.trim() },
    });
    await writeAuditLog({
      action: "UPDATE",
      entityType: "MediaFolder",
      entityId: folder.id,
      userId: user.id,
    });
    return NextResponse.json({ folder });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json(
        { error: "Nama folder sudah digunakan pada lokasi tersebut." },
        { status: 409 },
      );
    if ((error as { code?: string })?.code === "P2025")
      return NextResponse.json({ error: "Folder tidak ditemukan." }, { status: 404 });
    throw error;
  }
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "media.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID folder wajib diisi." }, { status: 400 });
  const folder = await db.mediaFolder.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          media: { where: { deletedAt: null } },
          children: true,
        },
      },
    },
  });
  if (!folder) return NextResponse.json({ error: "Folder tidak ditemukan." }, { status: 404 });
  if (folder._count.media || folder._count.children)
    return NextResponse.json({ error: "Folder harus kosong sebelum dihapus." }, { status: 409 });
  await db.mediaFolder.delete({ where: { id } });
  await writeAuditLog({
    action: "DELETE",
    entityType: "MediaFolder",
    entityId: id,
    userId: user.id,
  });
  return NextResponse.json({ ok: true });
}
