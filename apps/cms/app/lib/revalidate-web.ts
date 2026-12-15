export async function revalidatePublicWebsite() {
  const baseUrl = process.env.NEXT_PUBLIC_WEB_URL;
  const secret = process.env.WEB_REVALIDATION_SECRET;
  if (!baseUrl || !secret || secret.length < 32) {
    console.error("[Galung CMS] Public website revalidation is not configured.");
    return false;
  }

  try {
    const response = await fetch(new URL("/api/revalidate", baseUrl), {
      method: "POST",
      headers: { authorization: `Bearer ${secret}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) {
      console.error(`[Galung CMS] Public website revalidation failed (${response.status}).`);
      return false;
    }
    return true;
  } catch {
    console.error("[Galung CMS] Public website revalidation request failed.");
    return false;
  }
}
