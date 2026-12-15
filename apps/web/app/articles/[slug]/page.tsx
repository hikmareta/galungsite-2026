import {
  generateMetadata as generateLocalizedMetadata,
  LocalizedArticlePage,
} from "../../public-pages/article-page";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  return generateLocalizedMetadata({
    params: params.then(({ slug }) => ({ locale: "id", slug })),
  });
}

export default function DefaultArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  return <LocalizedArticlePage params={params.then(({ slug }) => ({ locale: "id", slug }))} />;
}
