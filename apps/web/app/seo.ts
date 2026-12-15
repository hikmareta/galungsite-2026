import type { Metadata } from "next";
import { appConfig, type Locale } from "@galung/config";

export const siteUrl = (process.env.NEXT_PUBLIC_WEB_URL ?? appConfig.webUrl).replace(/\/+$/, "");

export function absoluteUrl(path: string) {
  return new URL(path || "/", `${siteUrl}/`).toString();
}

export function localizedPath(locale: Locale, path = "/") {
  const normalized = `/${path.replace(/^\/+/, "").replace(/\/+$/, "")}`.replace(/^\/$/, "/");
  return locale === "id" ? normalized : normalized === "/" ? "/en" : `/en${normalized}`;
}

export function localizedAlternates(paths: Partial<Record<Locale, string>>) {
  const languages: Record<string, string> = {};
  for (const locale of ["id", "en"] as const) {
    const path = paths[locale];
    if (path) languages[locale] = absoluteUrl(path);
  }
  return languages;
}

export function localizedMetadata({
  locale,
  title,
  description,
  path,
  alternates,
  image = "/opengraph-image.png",
  type = "website",
  noIndex = false,
}: {
  locale: Locale;
  title: string;
  description?: string | null;
  path: string;
  alternates?: Partial<Record<Locale, string>>;
  image?: string | null;
  type?: "website" | "article";
  noIndex?: boolean;
}): Metadata {
  const currentPath = localizedPath(locale, path);
  const alternatePaths = { [locale]: currentPath, ...alternates } as Partial<
    Record<Locale, string>
  >;
  const resolvedDescription = description?.trim() || undefined;
  const resolvedImage = image || "/opengraph-image.png";
  return {
    title,
    description: resolvedDescription,
    alternates: {
      canonical: currentPath,
      languages: localizedAlternates(alternatePaths),
    },
    robots: noIndex ? { index: false, follow: false, noarchive: true } : undefined,
    openGraph: {
      title,
      description: resolvedDescription,
      url: absoluteUrl(currentPath),
      siteName: "Galung.id",
      locale: locale === "id" ? "id_ID" : "en_US",
      type,
      images: [{ url: absoluteUrl(resolvedImage), alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: resolvedDescription,
      images: [absoluteUrl(resolvedImage)],
    },
  };
}

export function pageUrl(locale: Locale, slug: string) {
  return localizedPath(locale, slug === "" ? "/" : `/${encodeURIComponent(slug)}`);
}

export function contentAlternates(locale: Locale, currentPath: string, pairedSlug?: string | null) {
  if (!pairedSlug) return { [locale]: currentPath } as Partial<Record<Locale, string>>;
  const otherLocale: Locale = locale === "id" ? "en" : "id";
  return {
    [locale]: currentPath,
    [otherLocale]: localizedPath(otherLocale, pairedSlug),
  } as Partial<Record<Locale, string>>;
}
