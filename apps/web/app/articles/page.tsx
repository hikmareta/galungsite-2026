import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DefaultArticlesRoute({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; tag?: string; q?: string; page?: string }>;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string" && value.trim()) params.set(key, value);
  }
  redirect(`/id/articles${params.size ? `?${params.toString()}` : ""}`);
}
