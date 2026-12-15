import type { Metadata } from "next";
import { DownloadPage } from "../public-pages/download-page";
import { localizedMetadata } from "../seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = localizedMetadata({
  locale: "id",
  title: "Unduh Galung | Galung",
  description: "Pilih rilis Galung yang sesuai dengan perangkat Anda.",
  path: "/download",
  alternates: { en: "/en/download" },
});

export default function DefaultDownloadPage({
  searchParams,
}: {
  searchParams: Promise<{ platform?: string }>;
}) {
  return <DownloadPage params={Promise.resolve({ locale: "id" })} searchParams={searchParams} />;
}
