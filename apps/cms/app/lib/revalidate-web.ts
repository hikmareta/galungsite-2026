export type PublicRevalidationResult =
  | { ok: true; attempts: number }
  | { ok: false; attempts: number; reason: "not_configured" | "request_failed" };

type RevalidationContext = {
  reason?: string;
  entityType?: string;
  entityId?: string;
};

const RETRY_DELAYS_MS = [0, 250, 750] as const;

export async function revalidatePublicWebsite(
  context: RevalidationContext = {},
): Promise<PublicRevalidationResult> {
  const baseUrl = process.env.NEXT_PUBLIC_WEB_URL;
  const secret = process.env.WEB_REVALIDATION_SECRET;
  if (!baseUrl || !secret || secret.length < 32) {
    console.error("[Galung CMS] Public website revalidation is not configured.", {
      reason: context.reason ?? "content-change",
      entityType: context.entityType,
      entityId: context.entityId,
    });
    return { ok: false, attempts: 0, reason: "not_configured" };
  }

  for (let index = 0; index < RETRY_DELAYS_MS.length; index += 1) {
    const delay = RETRY_DELAYS_MS[index];
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    try {
      const response = await fetch(new URL("/api/revalidate", baseUrl), {
        method: "POST",
        headers: {
          authorization: `Bearer ${secret}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          reason: context.reason ?? "content-change",
          entityType: context.entityType,
          entityId: context.entityId,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(5_000),
      });
      if (response.ok) return { ok: true, attempts: index + 1 };
      console.error("[Galung CMS] Public website revalidation failed.", {
        status: response.status,
        attempt: index + 1,
        reason: context.reason ?? "content-change",
        entityType: context.entityType,
        entityId: context.entityId,
      });
    } catch {
      console.error("[Galung CMS] Public website revalidation request failed.", {
        attempt: index + 1,
        reason: context.reason ?? "content-change",
        entityType: context.entityType,
        entityId: context.entityId,
      });
    }
  }

  return { ok: false, attempts: RETRY_DELAYS_MS.length, reason: "request_failed" };
}
