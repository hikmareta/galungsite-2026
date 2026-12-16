import { unstable_cache } from "next/cache";
import { db } from "@galung/database";

export type PublicLocale = "id" | "en";

// CMS-to-web revalidation is an optimization, not a requirement for correctness.
// A short TTL guarantees that published changes recover automatically even when
// the two deployments cannot reach each other for a moment.
const PUBLIC_CACHE_SECONDS = 15;

function firstArticleImage(body: unknown) {
  const html =
    typeof body === "string"
      ? body
      : body && typeof body === "object" && "html" in body && typeof body.html === "string"
        ? body.html
        : "";
  const source = html.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
  return source && /^(https?:\/\/|\/(?!\/))/.test(source) ? source : null;
}

function firstArticleImageAlt(body: unknown) {
  const html =
    typeof body === "string"
      ? body
      : body && typeof body === "object" && "html" in body && typeof body.html === "string"
        ? body.html
        : "";
  return html.match(/<img\b[^>]*\balt=["']([^"']*)["']/i)?.[1] ?? "";
}

export async function getActiveRedirect(source: string) {
  try {
    return await db.redirect.findFirst({
      where: { source, isActive: true },
      select: { destination: true, statusCode: true },
    });
  } catch {
    return null;
  }
}

const getCachedHomePage = unstable_cache(
  async (locale: PublicLocale) =>
    db.pageTranslation.findFirst({
      where: {
        locale,
        isPublished: true,
        page: { key: "home", status: "PUBLISHED" },
      },
      select: {
        title: true,
        slug: true,
        description: true,
        seoTitle: true,
        seoDescription: true,
        isPublished: true,
        sections: true,
      },
    }),
  ["public-home-page"],
  { tags: ["cms:public", "cms:pages"], revalidate: PUBLIC_CACHE_SECONDS },
);

const getCachedPageBySlug = unstable_cache(
  async (locale: PublicLocale, slug: string) =>
    db.pageTranslation.findFirst({
      where: {
        locale,
        slug,
        isPublished: true,
        page: { status: "PUBLISHED" },
      },
      select: {
        title: true,
        slug: true,
        description: true,
        seoTitle: true,
        seoDescription: true,
        isPublished: true,
        sections: true,
        page: {
          select: {
            key: true,
            translations: {
              where: { isPublished: true },
              select: { locale: true, slug: true },
            },
          },
        },
      },
    }),
  ["public-page-by-slug"],
  { tags: ["cms:public", "cms:pages"], revalidate: PUBLIC_CACHE_SECONDS },
);

const getCachedNavigation = unstable_cache(
  async (locale: PublicLocale) => {
    const [menus, englishHome] = await Promise.all([
      db.menu.findMany({
        where: { key: { in: ["main", "footer"] } },
        select: {
          key: true,
          items: {
            where: { locale },
            orderBy: { sortOrder: "asc" },
            select: { id: true, parentId: true, label: true, href: true, sortOrder: true },
          },
        },
      }),
      db.pageTranslation.findFirst({
        where: {
          locale: "en",
          isPublished: true,
          page: { key: "home", status: "PUBLISHED" },
        },
        select: { slug: true },
      }),
    ]);
    return { menus, englishHome };
  },
  ["public-navigation"],
  { tags: ["cms:public", "cms:navigation", "cms:pages"], revalidate: PUBLIC_CACHE_SECONDS },
);

const getCachedPublishedArticles = unstable_cache(
  async (locale: PublicLocale, take: number) => {
    const posts = await db.post.findMany({
      where: { status: "PUBLISHED", translations: { some: { locale, isPublished: true } } },
      orderBy: { publishedAt: "desc" },
      take,
      include: {
        translations: { where: { locale, isPublished: true } },
        featuredImage: { select: { url: true, altText: true } },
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
              image: post.featuredImage?.url ?? firstArticleImage(translation.body),
              imageAlt: post.featuredImage?.altText ?? firstArticleImageAlt(translation.body),
              date: post.publishedAt?.toISOString() ?? null,
            },
          ]
        : [];
    });
  },
  ["public-published-articles"],
  { tags: ["cms:public", "cms:articles", "cms:taxonomy"], revalidate: PUBLIC_CACHE_SECONDS },
);

const getPublishedArticleBySlugFresh = async (locale: PublicLocale, slug: string) =>
  db.postTranslation.findFirst({
    where: { slug, locale, isPublished: true, post: { status: "PUBLISHED" } },
    include: {
      post: {
        include: {
          author: { select: { name: true } },
          translations: {
            where: { isPublished: true },
            select: { locale: true, slug: true },
          },
          featuredImage: { select: { url: true, altText: true, caption: true } },
          categories: { include: { category: true } },
          tags: { include: { tag: true } },
          relatedTo: {
            where: { status: "PUBLISHED" },
            include: { translations: { where: { locale, isPublished: true } } },
          },
        },
      },
    },
  });

const getCachedArticleListing = unstable_cache(
  async (
    locale: PublicLocale,
    categorySlug: string,
    tagSlug: string,
    query: string,
    page: number,
    pageSize: number,
  ) => {
    const where = {
      status: "PUBLISHED" as const,
      translations: {
        some: {
          locale,
          isPublished: true,
          ...(query
            ? {
                OR: [
                  { title: { contains: query, mode: "insensitive" as const } },
                  { excerpt: { contains: query, mode: "insensitive" as const } },
                ],
              }
            : {}),
        },
      },
      ...(categorySlug ? { categories: { some: { category: { slug: categorySlug } } } } : {}),
      ...(tagSlug ? { tags: { some: { tag: { slug: tagSlug } } } } : {}),
    };

    const [total, articles, categories, tags] = await Promise.all([
      db.post.count({ where }),
      db.post.findMany({
        where,
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          translations: { where: { locale, isPublished: true } },
          categories: { include: { category: true } },
          tags: { include: { tag: true } },
          featuredImage: { select: { url: true, altText: true } },
        },
      }),
      db.category.findMany({
        where: {
          posts: {
            some: {
              post: {
                status: "PUBLISHED",
                translations: { some: { locale, isPublished: true } },
              },
            },
          },
        },
        orderBy: { name: "asc" },
      }),
      db.tag.findMany({
        where: {
          posts: {
            some: {
              post: {
                status: "PUBLISHED",
                translations: { some: { locale, isPublished: true } },
              },
            },
          },
        },
        orderBy: { name: "asc" },
      }),
    ]);

    return { total, articles, categories, tags };
  },
  ["public-article-listing"],
  { tags: ["cms:public", "cms:articles", "cms:taxonomy"], revalidate: PUBLIC_CACHE_SECONDS },
);

export function getPublishedHomePage(locale: PublicLocale) {
  return getCachedHomePage(locale);
}

export function getPublishedPageBySlug(locale: PublicLocale, slug: string) {
  return getCachedPageBySlug(locale, slug);
}

export function getPublicNavigation(locale: PublicLocale) {
  return getCachedNavigation(locale);
}

export async function getPublishedArticles(locale: PublicLocale, take = 24) {
  try {
    return await getCachedPublishedArticles(locale, Math.min(Math.max(take, 1), 100));
  } catch {
    console.error("[Galung web] Published article lookup failed.");
    return [];
  }
}

export function getPublishedArticleBySlug(locale: PublicLocale, slug: string) {
  // Detail pages are force-dynamic and must reflect unpublish immediately.
  // Listings and page-builder article sections remain tag-cached below.
  return getPublishedArticleBySlugFresh(locale, slug);
}

export function getPublishedArticleListing(
  locale: PublicLocale,
  options: {
    categorySlug?: string;
    tagSlug?: string;
    query?: string;
    page?: number;
    pageSize?: number;
  } = {},
) {
  return getCachedArticleListing(
    locale,
    options.categorySlug ?? "",
    options.tagSlug ?? "",
    options.query ?? "",
    Math.max(1, options.page ?? 1),
    Math.min(Math.max(1, options.pageSize ?? 12), 50),
  );
}
