import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@galung/database";
import { SiteFrame } from "../site-frame";
import { localizedMetadata, localizedPath } from "../seo";

export const dynamic = "force-dynamic";
const platforms = ["windows", "macos", "linux", "android", "ios"] as const;
const platformLabel: Record<(typeof platforms)[number], { id: string; en: string }> = {
  windows: { id: "Windows", en: "Windows" },
  macos: { id: "macOS", en: "macOS" },
  linux: { id: "Linux", en: "Linux" },
  android: { id: "Android", en: "Android" },
  ios: { id: "iOS", en: "iOS" },
};
const listOfStrings = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
const listOfFaq = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((item): item is { question: string; answer: string } =>
        Boolean(
          item &&
          typeof item === "object" &&
          typeof item.question === "string" &&
          typeof item.answer === "string",
        ),
      )
    : [];
const safeDownload = (value: string) =>
  (value.startsWith("/downloads/") &&
    (() => {
      try {
        const url = new URL(value, "https://galung.id");
        return url.origin === "https://galung.id" && url.pathname.startsWith("/downloads/");
      } catch {
        return false;
      }
    })()) ||
  (() => {
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  })();

async function getPublishedReleases(locale: "id" | "en") {
  return db.downloadRelease.findMany({
    where: {
      isPublished: true,
      locale,
      product: {
        status: "PUBLISHED",
        translations: { some: { locale, isPublished: true } },
      },
    },
    orderBy: [{ releasedAt: "desc" }, { platform: "asc" }],
    include: {
      product: { include: { translations: { where: { locale, isPublished: true } } } },
    },
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (locale !== "id" && locale !== "en") return { title: "Download | Galung" };
  return localizedMetadata({
    locale,
    title: locale === "id" ? "Unduh Galung | Galung" : "Download Galung | Galung",
    description:
      locale === "id"
        ? "Pilih rilis Galung yang sesuai dengan perangkat Anda."
        : "Choose the Galung release that fits your device.",
    path: "/download",
    alternates: {
      [locale === "id" ? "en" : "id"]: localizedPath(
        locale === "id" ? "en" : "id",
        "/download",
      ),
    },
  });
}

export async function DownloadPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ platform?: string }>;
}) {
  const { locale } = await params;
  if (locale !== "id" && locale !== "en") notFound();
  const isId = locale === "id";
  const query = await searchParams;
  const platform = platforms.includes(query.platform as (typeof platforms)[number])
    ? (query.platform as (typeof platforms)[number])
    : "";
  type Release = Awaited<ReturnType<typeof getPublishedReleases>>[number];
  let releases: Release[] = [];
  try {
    releases = await getPublishedReleases(locale);
  } catch {
    console.error("[Galung web] Download release lookup failed.");
  }
  const availablePlatforms = [
    ...new Set(
      releases
        .map((release) => release.platform)
        .filter((value): value is (typeof platforms)[number] =>
          platforms.includes(value as (typeof platforms)[number]),
        ),
    ),
  ];
  const visibleReleases = platform
    ? releases.filter((release) => release.platform === platform)
    : releases;
  const faq = visibleReleases.flatMap((release) => listOfFaq(release.faq));
  return (
    <SiteFrame locale={locale} currentPath={localizedPath(locale, "/download")}>
      <section className="page-section download-hero">
        <p className="page-eyebrow">{isId ? "UNDUH GALUNG" : "GET GALUNG"}</p>
        <h1>{isId ? "Mulai perjalanan angklung Anda" : "Start your Angklung journey"}</h1>
        <p className="page-lead">
          {isId
            ? "Pilih rilis yang sesuai dengan perangkat Anda. Informasi versi dan sistem berasal dari rilis yang dipublikasikan tim Galung."
            : "Choose a release for your device. Version and system information comes from releases published by the Galung team."}
        </p>
      </section>
      <section className="page-section download-content">
        <form className="download-platform-filter" method="get">
          <label className="field-control">
            {isId ? "Platform" : "Platform"}
            <select name="platform" defaultValue={platform}>
              <option value="">
                {isId ? "Semua platform yang tersedia" : "All available platforms"}
              </option>
              {availablePlatforms.map((item) => (
                <option key={item} value={item}>
                  {platformLabel[item][isId ? "id" : "en"]}
                </option>
              ))}
            </select>
          </label>
          <button className="ui-button ui-button-secondary" type="submit">
            {isId ? "Tampilkan" : "Show releases"}
          </button>
        </form>
        {visibleReleases.length ? (
          <div className="download-release-grid">
            {visibleReleases.map((release) => {
              const title = release.product.translations[0]?.title ?? release.product.key;
              const requirements = listOfStrings(release.systemRequirements);
              const guide = listOfStrings(release.installationGuide);
              const validUrl = safeDownload(release.downloadUrl);
              return (
                <article className="ui-card download-release-card" key={release.id}>
                  <div className="download-release-heading">
                    <span className="download-platform-icon" aria-hidden="true">
                      ↓
                    </span>
                    <div>
                      <p className="page-eyebrow">
                        {platformLabel[release.platform as (typeof platforms)[number]]?.[
                          isId ? "id" : "en"
                        ] ?? release.platform}
                      </p>
                      <h2>{title}</h2>
                    </div>
                  </div>
                  <p className="download-version">
                    {isId ? "Versi" : "Version"} {release.version}
                    {release.releasedAt
                      ? ` · ${release.releasedAt.toLocaleDateString(isId ? "id-ID" : "en-US")}`
                      : ""}
                  </p>
                  {release.fileName && (
                    <p className="download-filename">
                      {release.fileName}
                      {release.sizeBytes
                        ? ` · ${(release.sizeBytes / 1_000_000).toFixed(1)} MB`
                        : ""}
                    </p>
                  )}
                  {requirements.length > 0 && (
                    <div>
                      <h3>{isId ? "Persyaratan sistem" : "System requirements"}</h3>
                      <ul>
                        {requirements.map((item, index) => (
                          <li key={`${item}-${index}`}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {release.checksum && (
                    <details>
                      <summary>Checksum</summary>
                      <code>{release.checksum}</code>
                    </details>
                  )}
                  {validUrl ? (
                    <a
                      className="ui-button ui-button-primary"
                      href={release.downloadUrl}
                      rel={
                        release.downloadUrl.startsWith("https://")
                          ? "noopener noreferrer"
                          : undefined
                      }
                      target={release.downloadUrl.startsWith("https://") ? "_blank" : undefined}
                      download={release.fileName || undefined}
                    >
                      {isId ? "Unduh rilis" : "Download release"} <span aria-hidden="true">↓</span>
                    </a>
                  ) : (
                    <span className="download-unavailable">
                      {isId ? "Tautan unduhan belum tersedia" : "Download link unavailable"}
                    </span>
                  )}
                  {guide.length > 0 && (
                    <details>
                      <summary>{isId ? "Panduan instalasi" : "Installation guide"}</summary>
                      <ol>
                        {guide.map((item, index) => (
                          <li key={`${item}-${index}`}>{item}</li>
                        ))}
                      </ol>
                    </details>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <h2>{isId ? "Belum ada rilis download" : "No download releases yet"}</h2>
            <p>
              {isId
                ? "Rilis akan muncul setelah file, versi, platform, dan persyaratannya diverifikasi dan dipublikasikan di CMS."
                : "Releases appear after their file, version, platform, and requirements are verified and published in the CMS."}
            </p>
          </div>
        )}
        {faq.length > 0 && (
          <section className="download-faq">
            <p className="page-eyebrow">FAQ</p>
            <h2>{isId ? "Pertanyaan umum" : "Frequently asked questions"}</h2>
            {faq.map((item, index) => (
              <details key={`${item.question}-${index}`}>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </section>
        )}
      </section>
    </SiteFrame>
  );
}

export default DownloadPage;
