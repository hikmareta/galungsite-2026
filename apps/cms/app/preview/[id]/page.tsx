import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser, hasPermission } from "@galung/auth";
import { db } from "@galung/database";
import { PageSections } from "@galung/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Preview halaman | Galung CMS",
  robots: { index: false, follow: false, noarchive: true },
};

export default async function PagePreview({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ locale?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "content.read")) redirect("/dashboard");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const locale = query.locale === "en" ? "en" : "id";
  const page = await db.page.findUnique({ where: { id }, include: { translations: true } });
  const translation = page?.translations.find((item) => item.locale === locale);
  if (!page || !translation) notFound();
  const posts = await db.post.findMany({
    where: { status: "PUBLISHED", translations: { some: { locale } } },
    take: 24,
    orderBy: { updatedAt: "desc" },
    include: { translations: { where: { locale } } },
  });
  const articles = posts.flatMap((post) =>
    post.translations.map((item) => ({
      title: item.title,
      excerpt: item.excerpt,
      slug: item.slug,
    })),
  );
  return (
    <main className="preview-page">
      <div className="preview-bar">
        <span>
          Preview draft · {locale.toUpperCase()} · {page.status}
        </span>
        <Link href="/pages">Kembali ke CMS</Link>
      </div>
      <PageSections
        sections={translation.sections}
        className="preview-content"
        articles={articles}
        articleBaseUrl={`https://galung.id${locale === "en" ? "/en" : ""}`}
      />
    </main>
  );
}
