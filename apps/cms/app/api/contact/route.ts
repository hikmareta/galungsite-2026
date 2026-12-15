import { NextResponse } from "next/server";
import { db } from "@galung/database";
import { getSessionUser, hasPermission, writeAuditLog } from "@galung/auth";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "contact.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const validStatus = ["NEW", "IN_PROGRESS", "CLOSED"];
  const submissions = await db.contactSubmission.findMany({
    where:
      status && validStatus.includes(status)
        ? { status: status as "NEW" | "IN_PROGRESS" | "CLOSED" }
        : {},
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { managedBy: { select: { name: true } } },
  });
  return NextResponse.json({ submissions });
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "contact.manage"))
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.id !== "string" ||
    !["NEW", "IN_PROGRESS", "CLOSED"].includes(body.status)
  ) {
    return NextResponse.json({ error: "Status pesan tidak valid." }, { status: 400 });
  }
  const submission = await db.contactSubmission
    .update({
      where: { id: body.id },
      data: { status: body.status, managedById: user.id },
    })
    .catch((error: unknown) => {
      if ((error as { code?: string })?.code === "P2025") return null;
      throw error;
    });
  if (!submission) return NextResponse.json({ error: "Pesan tidak ditemukan." }, { status: 404 });
  await writeAuditLog({
    action: "UPDATE",
    entityType: "ContactSubmission",
    entityId: submission.id,
    userId: user.id,
    metadata: { status: submission.status },
  });
  return NextResponse.json({ submission });
}
