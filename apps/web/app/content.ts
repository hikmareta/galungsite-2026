import { db } from "@galung/database";

export function reportContentDatabaseUnavailable(area: string) {
  console.error(`[Galung web] PostgreSQL content lookup failed for ${area}.`);
}

export async function getPublishedArticles(locale: "id" | "en", take = 24) {
  try {
    const posts = await db.post.findMany({
      where: { status: "PUBLISHED", translations: { some: { locale } } },
      orderBy: { publishedAt: "desc" },
      take,
      include: {
        translations: { where: { locale } },
        featuredImage: { select: { url: true } },
      },
    });
    return posts.flatMap((post) => {
      const translation = post.translations[0];
      return translation
        ? [
            {
              title: translation.title,
              excerpt: translation.excerpt,
              slug: translation.slug,
              body: translation.body,
              image: post.featuredImage?.url ?? null,
              date: post.publishedAt?.toISOString() ?? null,
            },
          ]
        : [];
    });
  } catch {
    reportContentDatabaseUnavailable("published articles");
    return [];
  }
}
