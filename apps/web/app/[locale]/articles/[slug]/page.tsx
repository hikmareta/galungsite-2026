import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@galung/database";
import { SiteFrame } from "../../../site-frame";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; slug: string }> };
async function getArticle(locale: "id" | "en", slug: string) {
  try {
    return await db.postTranslation.findFirst({ where: { slug, locale, post: { status: "PUBLISHED" } }, include: { post: true } });
  } catch {
    return null;
  }
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (locale !== "id" && locale !== "en") return { title: "Article not found | Galung" };
  const article = await getArticle(locale, slug);
  return article ? { title: article.seoTitle || article.title, description: article.seoDescription || article.excerpt || undefined } : { title: "Article not found | Galung" };
}
function paragraphs(body: unknown): string[] {
  if (typeof body === "string") return body.split(/\n{2,}/).filter(Boolean);
  if (!Array.isArray(body)) return [];
  return body.flatMap((block) => typeof block === "string" ? [block] : block && typeof block === "object" && "text" in block && typeof block.text === "string" ? [block.text] : []);
}
export default async function LocalizedArticlePage({ params }: Props) {
  const { locale, slug } = await params;
  if (locale !== "id" && locale !== "en") notFound();
  const article = await getArticle(locale, slug);
  if (!article) notFound();
  return <SiteFrame locale={locale}><article className="page-section article-page"><p className="page-eyebrow">{locale === "id" ? "ARTIKEL GALUNG" : "GALUNG ARTICLE"}</p><h1>{article.title}</h1>{article.excerpt && <p className="page-lead">{article.excerpt}</p>}{paragraphs(article.body).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</article></SiteFrame>;
}
