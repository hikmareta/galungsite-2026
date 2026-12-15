import Link from "next/link";
import { db } from "@galung/database";
import { isSafeContentUrl } from "@galung/types";
import { SiteHeader } from "./site-header";
import { getPublicNavigation } from "./public-content";
import { localizedPath } from "./seo";

type MenuEntry = {
  id: string;
  parentId: string | null;
  label: string;
  href: string;
  sortOrder: number;
};
type SiteMenu = { key: string; items: MenuEntry[] };

function normalizePublicHref(href: string, locale: "id" | "en") {
  if (locale !== "id") return href;
  if (href === "/id") return "/";
  if (href.startsWith("/id/")) return href.slice(3) || "/";
  return href;
}

export async function SiteFrame({
  children,
  locale,
  currentPath = locale === "id" ? "/" : "/en",
}: {
  children: React.ReactNode;
  locale: "id" | "en";
  currentPath?: string;
}) {
  let menus: SiteMenu[] = [];
  let alternateHref: string | null = null;
  let downloadHref: string | null = null;
  try {
    const navigation = await getPublicNavigation(locale);
    menus = navigation.menus.map((menu) => ({
      ...menu,
      items: menu.items.map((item) => ({
        ...item,
        href: normalizePublicHref(item.href, locale),
      })),
    }));
  } catch {
    console.error(
      "[Galung web] Navigation lookup failed; rendering page without database navigation.",
    );
  }
  const main = menus.find((menu) => menu.key === "main");
  const footer = menus.find((menu) => menu.key === "footer");
  const isHomePath =
    currentPath.split("?")[0].replace(/\/+$/, "") === localizedPath(locale).replace(/\/+$/, "");
  const mainItems =
    main?.items ??
    (isHomePath
      ? [
          {
            id: "fallback-products",
            parentId: null,
            label: locale === "id" ? "Produk" : "Products",
            href: "#products",
            sortOrder: 1,
          },
          {
            id: "fallback-features",
            parentId: null,
            label: locale === "id" ? "Fitur" : "Features",
            href: "#features",
            sortOrder: 2,
          },
          {
            id: "fallback-portfolio",
            parentId: null,
            label: "Portfolio",
            href: "#portfolio",
            sortOrder: 3,
          },
          {
            id: "fallback-news",
            parentId: null,
            label: locale === "id" ? "Berita" : "News",
            href: "#news",
            sortOrder: 4,
          },
          {
            id: "fallback-about",
            parentId: null,
            label: locale === "id" ? "Tentang" : "About",
            href: "#products",
            sortOrder: 5,
          },
        ]
      : []);
  const homeHref = localizedPath(locale);
  const downloadItem = mainItems.find((item) => /download/i.test(item.label));
  if (downloadItem && isSafeContentUrl(downloadItem.href)) {
    if (/^https:\/\//i.test(downloadItem.href)) {
      downloadHref = downloadItem.href;
    } else {
      const builtInDownload = downloadItem.href.match(/^\/(?:(id|en)\/)?download\/?$/);
      if (builtInDownload) {
        try {
          const downloadLocale = (builtInDownload[1] ?? locale) as "id" | "en";
          const releaseCount = await db.downloadRelease.count({
            where: {
              isPublished: true,
              product: {
                status: "PUBLISHED",
                translations: {
                  some: { locale: downloadLocale, isPublished: true },
                },
              },
            },
          });
          if (releaseCount > 0) downloadHref = localizedPath(locale, "/download");
        } catch {
          downloadHref = null;
        }
      }
      const match = downloadItem.href.match(/^\/(?:(id|en)\/)?([^/?#]+)$/);
      if (!builtInDownload && match) {
        try {
          const pageLocale = (match[1] ?? locale) as "id" | "en";
          const published = await db.pageTranslation.findFirst({
            where: {
              locale: pageLocale,
              slug: decodeURIComponent(match[2]),
              isPublished: true,
              page: { status: "PUBLISHED" },
            },
            select: { slug: true },
          });
          if (published) downloadHref = downloadItem.href;
        } catch {
          downloadHref = null;
        }
      }
    }
  }
  const cleanPath = currentPath.split("?")[0].replace(/\/+$/, "") || "/";
  const articlePath = cleanPath.match(/^\/(?:(id|en)\/)?articles(?:\/([^/]+))?$/);
  const localizedBuiltin = cleanPath.match(
    /^\/(?:(id|en)\/)?(products|portfolio|download|contact)$/,
  );
  const productDetail = cleanPath.match(/^\/(?:(id|en)\/)?products\/([^/]+)$/);
  const portfolioDetail = cleanPath.match(/^\/(?:(id|en)\/)?portfolio\/([^/]+)$/);
  const localizedPagePath =
    cleanPath !== "/" && cleanPath !== "/en" ? cleanPath.match(/^\/(?:(id|en)\/)?([^/]+)$/) : null;
  try {
    if (articlePath?.[2]) {
      const currentLocale = (articlePath[1] ?? locale) as "id" | "en";
      const paired = await db.postTranslation.findFirst({
        where: {
          locale: currentLocale,
          slug: decodeURIComponent(articlePath[2]),
          isPublished: true,
          post: {
            status: "PUBLISHED",
            translations: {
              some: {
                locale: currentLocale === "id" ? "en" : "id",
                isPublished: true,
              },
            },
          },
        },
        select: {
          post: {
            select: {
              translations: {
                where: { locale: currentLocale === "id" ? "en" : "id" },
                select: { slug: true },
              },
            },
          },
        },
      });
      const pairedSlug = paired?.post.translations[0]?.slug;
      if (pairedSlug)
        alternateHref = localizedPath(
          currentLocale === "id" ? "en" : "id",
          `/articles/${encodeURIComponent(pairedSlug)}`,
        );
    } else if (articlePath) {
      alternateHref = localizedPath(locale === "id" ? "en" : "id", "/articles");
    } else if (localizedBuiltin) {
      const currentLocale = (localizedBuiltin[1] ?? locale) as "id" | "en";
      alternateHref = localizedPath(
        currentLocale === "id" ? "en" : "id",
        `/${localizedBuiltin[2]}`,
      );
    } else if (productDetail) {
      const currentLocale = (productDetail[1] ?? locale) as "id" | "en";
      const paired = await db.productTranslation.findFirst({
        where: {
          locale: currentLocale,
          slug: decodeURIComponent(productDetail[2]),
          isPublished: true,
          product: {
            status: "PUBLISHED",
            translations: {
              some: {
                locale: currentLocale === "id" ? "en" : "id",
                isPublished: true,
              },
            },
          },
        },
        select: {
          product: {
            select: {
              translations: {
                where: { locale: currentLocale === "id" ? "en" : "id" },
                select: { slug: true },
              },
            },
          },
        },
      });
      const pairedSlug = paired?.product.translations[0]?.slug;
      if (pairedSlug)
        alternateHref = localizedPath(
          currentLocale === "id" ? "en" : "id",
          `/products/${encodeURIComponent(pairedSlug)}`,
        );
    } else if (portfolioDetail) {
      const currentLocale = (portfolioDetail[1] ?? locale) as "id" | "en";
      const paired = await db.portfolioTranslation.findFirst({
        where: {
          locale: currentLocale,
          slug: decodeURIComponent(portfolioDetail[2]),
          isPublished: true,
          project: {
            status: "PUBLISHED",
            translations: {
              some: {
                locale: currentLocale === "id" ? "en" : "id",
                isPublished: true,
              },
            },
          },
        },
        select: {
          project: {
            select: {
              translations: {
                where: { locale: currentLocale === "id" ? "en" : "id" },
                select: { slug: true },
              },
            },
          },
        },
      });
      const pairedSlug = paired?.project.translations[0]?.slug;
      if (pairedSlug)
        alternateHref = localizedPath(
          currentLocale === "id" ? "en" : "id",
          `/portfolio/${encodeURIComponent(pairedSlug)}`,
        );
    } else if (localizedPagePath) {
      const currentLocale = (localizedPagePath[1] ?? locale) as "id" | "en";
      const paired = await db.pageTranslation.findFirst({
        where: {
          locale: currentLocale,
          slug: decodeURIComponent(localizedPagePath[2]),
          isPublished: true,
          page: {
            status: "PUBLISHED",
            translations: {
              some: {
                locale: currentLocale === "id" ? "en" : "id",
                isPublished: true,
              },
            },
          },
        },
        select: {
          page: {
            select: {
              key: true,
              translations: {
                where: { locale: currentLocale === "id" ? "en" : "id" },
                select: { slug: true },
              },
            },
          },
        },
      });
      const pairedSlug = paired?.page.translations[0]?.slug;
      const pairedLocale = currentLocale === "id" ? "en" : "id";
      if (paired?.page.key === "home") alternateHref = localizedPath(pairedLocale);
      else if (pairedSlug)
        alternateHref = localizedPath(pairedLocale, `/${encodeURIComponent(pairedSlug)}`);
    } else if (cleanPath === "/" || cleanPath === "/en") {
      alternateHref = locale === "id" ? "/en" : "/";
    }
  } catch {
    alternateHref = null;
  }
  return (
    <div className="site-frame">
      <SiteHeader
        items={mainItems}
        locale={locale}
        alternateHref={alternateHref}
        downloadHref={downloadHref}
        currentPath={currentPath}
        homeHref={homeHref}
      />
      <main>{children}</main>
      <footer className="site-footer">
        <div>
          <Link className="site-brand" href={homeHref}>
            <span className="site-brand-mark" aria-hidden="true">
              G
            </span>
            <span>galung</span>
          </Link>
          <p className="muted">Music for a more inclusive world.</p>
        </div>
        {footer && (
          <nav aria-label={locale === "id" ? "Navigasi footer" : "Footer navigation"}>
            <ul>
              {footer.items
                .filter((item) => !item.parentId)
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((item) => (
                  <li key={item.id}>
                    <Link href={item.href}>{item.label}</Link>
                  </li>
                ))}
            </ul>
          </nav>
        )}
        <small>
          © {new Date().getFullYear()} Galung
          <br />
          Made for music, together.
        </small>
      </footer>
    </div>
  );
}
