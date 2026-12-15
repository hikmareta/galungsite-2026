import { NextResponse } from "next/server";
import type { Prisma } from "@galung/database";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";
import { isSafeContentUrl } from "@galung/types";
import { navigationLinksResolve } from "./validation";
import { revalidatePublicWebsite } from "../../lib/revalidate-web";

type MenuEntry = { clientId: string; label: string; href: string; parentClientId?: string | null };
const isLocale = (value: unknown): value is "id" | "en" => value === "id" || value === "en";
function validateItems(items: unknown): items is MenuEntry[] {
  if (!Array.isArray(items) || items.length > 100) return false;
  const ids = new Set<string>();
  for (const item of items) {
    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item) ||
      Object.keys(item).some(
        (key) => !["clientId", "label", "href", "parentClientId"].includes(key),
      ) ||
      typeof item.clientId !== "string" ||
      !item.clientId.trim() ||
      ids.has(item.clientId) ||
      typeof item.label !== "string" ||
      !item.label.trim() ||
      item.label.length > 160 ||
      typeof item.href !== "string" ||
      item.href.trim().length > 2048 ||
      !isSafeContentUrl(item.href.trim()) ||
      (item.parentClientId !== undefined &&
        item.parentClientId !== null &&
        typeof item.parentClientId !== "string")
    )
      return false;
    ids.add(item.clientId);
  }
  const byId = new Map(items.map((item) => [item.clientId, item]));
  for (const item of items) {
    if (
      item.parentClientId === item.clientId ||
      (item.parentClientId && !byId.has(item.parentClientId))
    )
      return false;
    const visited = new Set<string>([item.clientId]);
    let parentId = item.parentClientId ?? null;
    while (parentId) {
      if (visited.has(parentId)) return false;
      visited.add(parentId);
      parentId = byId.get(parentId)?.parentClientId ?? null;
    }
  }
  return true;
}

async function replaceLocaleItems(
  tx: Prisma.TransactionClient,
  menuId: string,
  locale: "id" | "en",
  items: MenuEntry[],
) {
  await tx.menuItem.deleteMany({ where: { menuId, locale } });
  const ids = new Map<string, string>();
  for (const [sortOrder, item] of items.entries()) {
    const created = await tx.menuItem.create({
      data: {
        menuId,
        locale,
        parentId: null,
        label: item.label.trim(),
        href: item.href.trim(),
        sortOrder,
      },
    });
    ids.set(item.clientId, created.id);
  }
  for (const item of items) {
    const id = ids.get(item.clientId);
    if (id && item.parentClientId) {
      await tx.menuItem.update({
        where: { id },
        data: { parentId: ids.get(item.parentClientId)! },
      });
    }
  }
}

export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "navigation.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const menus = await db.menu.findMany({
    orderBy: { name: "asc" },
    include: { items: { orderBy: [{ locale: "asc" }, { sortOrder: "asc" }] } },
  });
  return NextResponse.json({ menus });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "navigation.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.key !== "string" ||
    !body.key.trim() ||
    typeof body.name !== "string" ||
    !body.name.trim()
  )
    return NextResponse.json({ error: "Key dan nama wajib diisi." }, { status: 400 });
  const locale = isLocale(body.locale) ? body.locale : "id";
  const items = body.items === undefined ? [] : body.items;
  if (!validateItems(items))
    return NextResponse.json(
      { error: "Item menu, urutan, parent, atau tautan tidak valid." },
      { status: 400 },
    );
  if (!(await navigationLinksResolve(items)))
    return NextResponse.json(
      { error: "Tautan internal tidak mengarah ke halaman atau artikel yang dipublikasikan." },
      { status: 400 },
    );
  try {
    const menu = await db.$transaction(async (tx) => {
      const created = await tx.menu.create({
        data: { key: body.key.trim(), name: body.name.trim() },
      });
      await replaceLocaleItems(tx, created.id, locale, items);
      return tx.menu.findUniqueOrThrow({
        where: { id: created.id },
        include: { items: { orderBy: [{ locale: "asc" }, { sortOrder: "asc" }] } },
      });
    });
    await writeAuditLog({
      action: "CREATE",
      entityType: "Menu",
      entityId: menu.id,
      userId: user.id,
    });
    const revalidation = await revalidatePublicWebsite({
      reason: "navigation-created",
      entityType: "Menu",
      entityId: menu.id,
    });
    return NextResponse.json({ menu, revalidation }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json({ error: "Key menu sudah digunakan." }, { status: 409 });
    throw error;
  }
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "navigation.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string")
    return NextResponse.json({ error: "Menu tidak valid." }, { status: 400 });
  const menu = await db.menu.findUnique({ where: { id: body.id } });
  if (!menu) return NextResponse.json({ error: "Menu tidak ditemukan." }, { status: 404 });
  const locale = isLocale(body.locale) ? body.locale : "id";
  if (body.items !== undefined && !validateItems(body.items))
    return NextResponse.json(
      { error: "Item menu, urutan, parent, atau tautan tidak valid." },
      { status: 400 },
    );
  if (body.items !== undefined && !(await navigationLinksResolve(body.items)))
    return NextResponse.json(
      { error: "Tautan internal tidak mengarah ke halaman atau artikel yang dipublikasikan." },
      { status: 400 },
    );
  if (body.name !== undefined && (typeof body.name !== "string" || !body.name.trim()))
    return NextResponse.json({ error: "Nama menu wajib diisi." }, { status: 400 });
  if (body.key !== undefined && (typeof body.key !== "string" || !body.key.trim()))
    return NextResponse.json({ error: "Key menu wajib diisi." }, { status: 400 });
  try {
    const updated = await db.$transaction(async (tx) => {
      await tx.menu.update({
        where: { id: menu.id },
        data: {
          ...(typeof body.name === "string" ? { name: body.name.trim() } : {}),
          ...(typeof body.key === "string" ? { key: body.key.trim() } : {}),
        },
      });
      if (body.items !== undefined) await replaceLocaleItems(tx, menu.id, locale, body.items);
      return tx.menu.findUniqueOrThrow({
        where: { id: menu.id },
        include: { items: { orderBy: [{ locale: "asc" }, { sortOrder: "asc" }] } },
      });
    });
    await writeAuditLog({
      action: "UPDATE",
      entityType: "Menu",
      entityId: menu.id,
      userId: user.id,
      metadata: { locale },
    });
    const revalidation = await revalidatePublicWebsite({
      reason: "navigation-updated",
      entityType: "Menu",
      entityId: menu.id,
    });
    return NextResponse.json({ menu: updated, revalidation });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json({ error: "Key menu sudah digunakan." }, { status: 409 });
    throw error;
  }
}
