import Link from "next/link";
import { db } from "@galung/database";
import { isSafeContentUrl } from "@galung/types";
import { SiteHeader } from "./site-header";

type MenuEntry = {
  id: string;
  parentId: string | null;
  label: string;
  href: string;
  sortOrder: number;
};
type SiteMenu = { key: string; items: MenuEntry[] };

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
  let englishHome: { slug: string } | null = null;
  let alternateHref: string | null = null;
  let downloadHref: string | null = null;
  try {
    const [menuRows, homeTranslation] = await Promise.all([
      db.menu.findMany({
        where: { key: { in: ["main", "footer"] } },
        include: { items: { where: { locale }, orderBy: { sortOrder: "asc" } } },
      }),
      db.pageTranslation.findFirst({
        where: { locale: "en", page: { key: "home", status: "PUBLISHED" } },
        select: { slug: true },
      }),
    ]);
    menus = menuRows;
    englishHome = homeTranslation;
  } catch {
    console.error(
      "[Galung web] Navigation lookup failed; rendering page without database navigation.",
    );
  }
  const main = menus.find((menu) => menu.key === "main");
  const footer = menus.find((menu) => menu.key === "footer");
  const mainItems = main?.items ?? [];
  const homeHref =
    locale === "en" && englishHome ? `/en/${encodeURIComponent(englishHome.slug)}` : "/";
  const downloadItem = mainItems.find((item) => /download/i.test(item.label));
  if (downloadItem && isSafeContentUrl(downloadItem.href)) {
    if (/^https:\/\//i.test(downloadItem.href)) {
      downloadHref = downloadItem.href;
    } else {
      const builtInDownload = downloadItem.href.match(/^\/(id|en)\/download\/?$/);
      if (builtInDownload) {
        try {
          const releaseCount = await db.downloadRelease.count({
            where: {
              isPublished: true,
              product: {
                status: "PUBLISHED",
                translations: { some: { locale: builtInDownload[1] as "id" | "en" } },
              },
            },
          });
          if (releaseCount > 0) downloadHref = downloadItem.href;
        } catch {
          downloadHref = null;
        }
      }
      const match = downloadItem.href.match(/^\/(id|en)\/([^/?#]+)$/);
      if (!builtInDownload && match) {
        try {
          const published = await db.pageTranslation.findFirst({
            where: {
              locale: match[1] as "id" | "en",
              slug: decodeURIComponent(match[2]),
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
  const localizedBuiltin = cleanPath.match(/^\/(id|en)\/(products|portfolio|download|contact)$/);
  const productDetail = cleanPath.match(/^\/(id|en)\/products\/([^/]+)$/);
  const portfolioDetail = cleanPath.match(/^\/(id|en)\/portfolio\/([^/]+)$/);
  const localizedPagePath = cleanPath.match(/^\/(id|en)\/([^/]+)$/);
  try {
    if (articlePath?.[2]) {
      const currentLocale = articlePath[1] === "en" ? "en" : "id";
      const paired = await db.postTranslation.findFirst({
        where: {
          locale: currentLocale,
          slug: decodeURIComponent(articlePath[2]),
          post: {
            status: "PUBLISHED",
            translations: { some: { locale: currentLocale === "id" ? "en" : "id" } },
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
        alternateHref = `/${currentLocale === "id" ? "en" : "id"}/articles/${encodeURIComponent(pairedSlug)}`;
    } else if (articlePath) {
      alternateHref = locale === "id" ? "/en/articles" : "/articles";
    } else if (localizedBuiltin) {
      alternateHref = `/${localizedBuiltin[1] === "id" ? "en" : "id"}/${localizedBuiltin[2]}`;
    } else if (productDetail) {
      const currentLocale = productDetail[1] as "id" | "en";
      const paired = await db.productTranslation.findFirst({
        where: {
          locale: currentLocale,
          slug: decodeURIComponent(productDetail[2]),
          product: {
            status: "PUBLISHED",
            translations: { some: { locale: currentLocale === "id" ? "en" : "id" } },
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
        alternateHref = `/${currentLocale === "id" ? "en" : "id"}/products/${encodeURIComponent(pairedSlug)}`;
    } else if (portfolioDetail) {
      const currentLocale = portfolioDetail[1] as "id" | "en";
      const paired = await db.portfolioTranslation.findFirst({
        where: {
          locale: currentLocale,
          slug: decodeURIComponent(portfolioDetail[2]),
          project: {
            status: "PUBLISHED",
            translations: { some: { locale: currentLocale === "id" ? "en" : "id" } },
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
        alternateHref = `/${currentLocale === "id" ? "en" : "id"}/portfolio/${encodeURIComponent(pairedSlug)}`;
    } else if (localizedPagePath) {
      const currentLocale = localizedPagePath[1] as "id" | "en";
      const paired = await db.pageTranslation.findFirst({
        where: {
          locale: currentLocale,
          slug: decodeURIComponent(localizedPagePath[2]),
          page: {
            status: "PUBLISHED",
            translations: { some: { locale: currentLocale === "id" ? "en" : "id" } },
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
      if (paired?.page.key === "home" && pairedLocale === "id") alternateHref = "/";
      else if (pairedSlug) alternateHref = `/${pairedLocale}/${encodeURIComponent(pairedSlug)}`;
    } else if (cleanPath === "/" || cleanPath === "/en") {
      alternateHref = locale === "id" ? (englishHome ? `/en/${englishHome.slug}` : null) : "/";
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
