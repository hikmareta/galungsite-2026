import { DownloadPage } from "../../public-pages/download-page";

export const dynamic = "force-dynamic";

export default function IndonesianDownloadPage({
  searchParams,
}: {
  searchParams: Promise<{ platform?: string }>;
}) {
  return <DownloadPage params={Promise.resolve({ locale: "id" })} searchParams={searchParams} />;
}
