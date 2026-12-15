import type { Metadata } from "next";
import {
  LocalizedCmsPage,
  localizedCmsPageMetadata,
} from "../../localized-page";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return localizedCmsPageMetadata("id", (await params).slug);
}

export default async function IndonesianCmsPage({ params }: Props) {
  return <LocalizedCmsPage locale="id" slug={(await params).slug} />;
}
