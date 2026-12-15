import { NextResponse } from "next/server";
import { destroySession, getSessionUser, writeAuditLog } from "@galung/auth";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    await destroySession();
    if (user)
      await writeAuditLog({
        action: "LOGOUT",
        entityType: "User",
        entityId: user.id,
        userId: user.id,
      });
    return NextResponse.redirect(new URL("/login", process.env.NEXT_PUBLIC_CMS_URL ?? request.url));
  } catch (error) {
    console.error("CMS logout failed", error);
    return NextResponse.redirect(
      new URL("/login?error=logout", process.env.NEXT_PUBLIC_CMS_URL ?? request.url),
    );
  }
}
