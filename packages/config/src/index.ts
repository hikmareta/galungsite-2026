export const locales = ["id", "en"] as const;
export type Locale = (typeof locales)[number];

export const appConfig = {
  webUrl: process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000",
  cmsUrl: process.env.NEXT_PUBLIC_CMS_URL ?? "http://localhost:3001",
  defaultLocale: "id" satisfies Locale,
} as const;

export const localeLabels = {
  id: "Bahasa Indonesia",
  en: "English",
} as const;
