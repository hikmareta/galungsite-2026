import type { Metadata } from "next";
import {
  LocalizedCmsPage,
  localizedCmsPageMetadata,
} from "../../localized-page";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return localizedCmsPageMetadata("en", (await params).slug);
}

export default async function EnglishCmsPage({ params }: Props) {
  return <LocalizedCmsPage locale="en" slug={(await params).slug} />;
}
