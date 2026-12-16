import type { Metadata } from "next";
import { SiteFrame } from "../site-frame";
import { localizedMetadata } from "../seo";
import { CreatorProfile } from "./creator-profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = localizedMetadata({
  locale: "id",
  title: "Pencipta Galung",
  description: "Kenali Ardian Sumarwan, pencipta Galung.",
  path: "/pencipta-galung",
});

export default function CreatorPage() {
  return (
    <SiteFrame locale="id" currentPath="/pencipta-galung">
      <CreatorProfile />
    </SiteFrame>
  );
}
