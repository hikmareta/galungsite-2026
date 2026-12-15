import { DownloadPage } from "../../public-pages/download-page";

export const dynamic = "force-dynamic";

export default function EnglishDownloadPage({
  searchParams,
}: {
  searchParams: Promise<{ platform?: string }>;
}) {
  return <DownloadPage params={Promise.resolve({ locale: "en" })} searchParams={searchParams} />;
}
