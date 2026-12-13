import { db } from "@galung/database";

export async function getPublishedArticles(locale: "id" | "en", take = 24) {
  const posts = await db.post.findMany({
    where: { status: "PUBLISHED", translations: { some: { locale } } },
    orderBy: { updatedAt: "desc" },
    take,
    include: { translations: { where: { locale } } },
  });
  return posts.flatMap((post) => {
    const translation = post.translations[0];
    return translation ? [{ title: translation.title, excerpt: translation.excerpt, slug: translation.slug, body: translation.body }] : [];
  });
}
