import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
export async function GET(request: Request) { const user = await getSessionUser(); if (!user || !hasPermission(user, "content.read")) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 }); const url = new URL(request.url); const entityType = url.searchParams.get("entityType"); const entityId = url.searchParams.get("entityId"); if (!entityType || !entityId) return NextResponse.json({ error: "Entity wajib diisi." }, { status: 400 }); return NextResponse.json({ revisions: await db.contentRevision.findMany({ where: { entityType, entityId }, orderBy: { version: "desc" }, include: { author: { select: { name: true } } } }) }); }
